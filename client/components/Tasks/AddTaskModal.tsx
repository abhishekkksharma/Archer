"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { IRoadmapPhaseData } from "./types";

interface AddTaskModalProps {
  activePhase: IRoadmapPhaseData | null;
  newTitle: string;
  newDescription: string;
  newHours: number;
  newPriority: "low" | "medium" | "high";
  newStatus: "not_started" | "in_progress" | "completed" | "blocked";
  submittingTask: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onHoursChange: (value: number) => void;
  onPriorityChange: (value: "low" | "medium" | "high") => void;
  onStatusChange: (
    value: "not_started" | "in_progress" | "completed" | "blocked"
  ) => void;
}

export default function AddTaskModal({
  activePhase,
  newTitle,
  newDescription,
  newHours,
  newPriority,
  newStatus,
  submittingTask,
  onClose,
  onSubmit,
  onTitleChange,
  onDescriptionChange,
  onHoursChange,
  onPriorityChange,
  onStatusChange,
}: AddTaskModalProps) {
  return (
    <AnimatePresence>
      {activePhase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl max-w-md w-full p-4 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Add Task
                </h3>

                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                  Phase {activePhase.phaseNumber}
                  {" · "}
                  {activePhase.title}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={onSubmit} className="space-y-3 pt-3">
              {/* Title */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                  Task Title *
                </label>

                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => onTitleChange(e.target.value)}
                  placeholder="e.g. Initialize Express and Prisma schema"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                  Description
                </label>

                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => onDescriptionChange(e.target.value)}
                  placeholder="What needs to be implemented?"
                  className="w-full resize-none rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              {/* Hours / Priority / Status */}
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    Hours
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newHours}
                    onChange={(e) => onHoursChange(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    Priority
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) =>
                      onPriorityChange(
                        e.target.value as "low" | "medium" | "high"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) =>
                      onStatusChange(
                        e.target.value as
                          | "not_started"
                          | "in_progress"
                          | "completed"
                          | "blocked"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingTask}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50"
                >
                  {submittingTask ? "Adding..." : "Add Task"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
