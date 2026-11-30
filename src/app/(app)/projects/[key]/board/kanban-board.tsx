"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveWorkItemAction } from "@/app/(app)/items/actions";
import { ItemRef, SEVERITY_LABEL, STATE_LABEL, TypeIcon } from "@/components/work-items/labels";
import { moveCard, type BoardColumns } from "@/modules/work-items/domain/board";
import { WORK_ITEM_STATES, type Severity, type WorkItemState, type WorkItemType } from "@/modules/work-items/domain/work-item";

export type BoardCard = {
  id: number;
  type: WorkItemType;
  title: string;
  priority: number;
  severity: Severity | null;
  assignee: string | null;
};

const COLUMN_PREFIX = "column:";
const columnId = (state: WorkItemState) => `${COLUMN_PREFIX}${state}`;

export function KanbanBoard({ initialColumns }: { initialColumns: BoardColumns<BoardCard> }) {
  const router = useRouter();
  const [columns, setColumns] = useState(initialColumns);
  const [snapshot, setSnapshot] = useState<BoardColumns<BoardCard> | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const sensors = useSensors(
    // Mouse: start after a small move so clicks still open the card
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Touch: long-press to drag, so a normal swipe still scrolls the board
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const containerOf = (id: string | number): WorkItemState | undefined => {
    if (typeof id === "string" && id.startsWith(COLUMN_PREFIX)) return id.slice(COLUMN_PREFIX.length) as WorkItemState;
    return WORK_ITEM_STATES.find((s) => columns[s].some((c) => c.id === id));
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setError(null);
    setSnapshot(columns);
    setActiveId(Number(active.id));
  };

  // Live move between columns while dragging
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const from = containerOf(active.id);
    const to = containerOf(over.id);
    if (!from || !to || from === to) return;
    const overIndex = columns[to].findIndex((c) => c.id === over.id);
    setColumns((current) => moveCard(current, Number(active.id), to, overIndex < 0 ? current[to].length : overIndex));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const before = snapshot;
    setSnapshot(null);
    if (!over || !before) {
      if (before) setColumns(before);
      return;
    }

    const to = containerOf(over.id);
    if (!to) return;
    const id = Number(active.id);
    const overIndex = columns[to].findIndex((c) => c.id === over.id);
    const next = overIndex < 0 ? columns : moveCard(columns, id, to, overIndex);
    setColumns(next);

    const orderedIds = next[to].map((c) => c.id);
    const unchanged = before[to].map((c) => c.id).join() === orderedIds.join();
    if (unchanged) return;

    startTransition(async () => {
      const failure = await moveWorkItemAction({ id, toState: to, orderedIds });
      if (failure) {
        setColumns(before);
        setError(failure);
      }
      router.refresh();
    });
  };

  const activeCard = activeId === null ? null : WORK_ITEM_STATES.flatMap((s) => columns[s]).find((c) => c.id === activeId);

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          if (snapshot) setColumns(snapshot);
          setSnapshot(null);
          setActiveId(null);
        }}
      >
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4">
          {WORK_ITEM_STATES.map((state) => (
            <Column key={state} state={state} cards={columns[state]} />
          ))}
        </div>
        <DragOverlay>{activeCard ? <CardBody card={activeCard} dragging /> : null}</DragOverlay>
      </DndContext>
    </div>
  );
}

function Column({ state, cards }: { state: WorkItemState; cards: BoardCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(state) });
  return (
    <section className="flex w-[85vw] max-w-80 shrink-0 snap-start flex-col gap-2 sm:w-72">
      <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
        {STATE_LABEL[state]} <span className="text-muted">{cards.length}</span>
      </h2>
      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={`flex min-h-32 flex-1 flex-col gap-2 rounded-xl border p-2 transition-colors ${
            isOver ? "border-accent bg-accent/5" : "border-border bg-surface/50"
          }`}
        >
          {cards.map((card) => (
            <SortableCard key={card.id} card={card} />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableCard({ card }: { card: BoardCard }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`touch-manipulation ${isDragging ? "opacity-40" : ""}`}
      {...attributes}
      {...listeners}
    >
      <CardBody card={card} />
    </li>
  );
}

const SEVERITY_STYLE: Record<Severity, string> = {
  CRITICAL: "text-red-600",
  HIGH: "text-orange-500",
  MEDIUM: "text-yellow-600",
  LOW: "text-muted",
};

function CardBody({ card, dragging = false }: { card: BoardCard; dragging?: boolean }) {
  return (
    <Link
      href={`/items/${card.id}`}
      draggable={false}
      className={`card flex flex-col gap-2 p-3 text-sm select-none ${dragging ? "rotate-2 shadow-lg" : "hover:border-accent"}`}
    >
      <span className="line-clamp-3">{card.title}</span>
      <span className="flex items-center gap-2 text-xs text-muted">
        <TypeIcon type={card.type} size={14} />
        <ItemRef id={card.id} />
        <span>P{card.priority}</span>
        {card.severity && <span className={SEVERITY_STYLE[card.severity]}>{SEVERITY_LABEL[card.severity]}</span>}
        {card.assignee && (
          <span
            className="ml-auto flex size-6 items-center justify-center rounded-full bg-accent/15 text-[10px] font-semibold text-accent"
            title={card.assignee}
          >
            {initials(card.assignee)}
          </span>
        )}
      </span>
    </Link>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
