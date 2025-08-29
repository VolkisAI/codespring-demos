"use client";

import { useState, useEffect } from "react";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LinkItem } from "./link-item";
import { AddLinkForm } from "./add-link-form";
import { getLinktreeLinks, reorderLinktreeLinks } from "@/actions/linktree-actions";
import { SelectLink } from "@/db/schema/links-schema";
import { toast } from "sonner";

interface LinkListProps {
  userId: string;
  links: SelectLink[];
  onLinksUpdate: (links: SelectLink[]) => void;
}

function SortableLinkItem({ link, onUpdate }: { link: SelectLink; onUpdate: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <LinkItem 
        link={link} 
        onUpdate={onUpdate} 
        isDragging={isDragging}
        dragHandleProps={listeners}
      />
    </div>
  );
}

export function LinkList({ userId, links: initialLinks, onLinksUpdate }: LinkListProps) {
  const [links, setLinks] = useState<SelectLink[]>(initialLinks);
  const [isLoading, setIsLoading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  const fetchLinks = async () => {
    setIsLoading(true);
    const result = await getLinktreeLinks(userId);
    if (result.success && result.data) {
      setLinks(result.data);
      onLinksUpdate(result.data);
    }
    setIsLoading(false);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = links.findIndex((link) => link.id === active.id);
    const newIndex = links.findIndex((link) => link.id === over.id);

    const newLinks = arrayMove(links, oldIndex, newIndex);
    setLinks(newLinks);
    onLinksUpdate(newLinks);

    const orderedIds = newLinks.map((link) => link.id);
    const result = await reorderLinktreeLinks(userId, orderedIds);

    if (!result.success) {
      toast.error("Failed to reorder links");
      fetchLinks();
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Your Links</h3>
      
      {links.length === 0 && !isLoading ? (
        <div className="text-center py-8 text-muted-foreground">
          No links yet. Add your first link below!
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={links.map(l => l.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {links.map((link) => (
                <SortableLinkItem key={link.id} link={link} onUpdate={fetchLinks} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      
      <AddLinkForm userId={userId} onAdd={fetchLinks} />
    </div>
  );
}