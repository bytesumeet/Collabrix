"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProjectForm } from "@/components/projects/project-form";
import { useCreateProject } from "@/hooks/use-projects";
import type { CreateProjectFormInput } from "@/schemas/project.schema";

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (projectTitle: string) => void;
}

export function CreateProjectDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateProjectDialogProps) {
  const createMutation = useCreateProject();

  const handleSubmit = async (values: CreateProjectFormInput) => {
    const response = await createMutation.mutateAsync(values);
    onOpenChange(false);
    onCreated?.(response.data.title);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
          <DialogDescription>
            Set up a new Collabrix workspace to organize tasks and collaborate
            with your team.
          </DialogDescription>
        </DialogHeader>

        <ProjectForm
          isPending={createMutation.isPending}
          onCancel={() => onOpenChange(false)}
          onSubmitProject={handleSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}
