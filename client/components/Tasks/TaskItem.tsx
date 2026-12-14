"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Trash2,
} from "lucide-react";
import TaskGuideDropdown from "./TaskGuideDropdown";
import { IRoadmapPhaseData, ITaskGuideState, ITaskItem } from "./types";

interface TaskItemProps {
  task: ITaskItem;
  phase: IRoadmapPhaseData;
  phaseIndex: number;
  taskIndex: number;
  isLast: boolean;
  isExpanded: boolean;
  guideState?: ITaskGuideState;
  onToggleStatus: (phaseIndex: number, taskIndex: number) => void;
  onDeleteTask: (
    phaseNumber: number,
    taskIdOrTitle: string,
    e: React.MouseEvent
  ) => void;
  onToggleDropdown: () => void;
  onRegenerateGuide: () => void;
}

export default function TaskItem({
  task,
  phase,
  phaseIndex,
  taskIndex,
  isLast,
  isExpanded,
  guideState,
  onToggleStatus,
  onDeleteTask,
  onToggleDropdown,
  onRegenerateGuide,
}: TaskItemProps) {
  const isCompleted = task.status === "completed";
  const isInProgress = task.status === "in_progress";
  const isBlocked = task.status === "blocked";

  const priority = task.priority || "high";
  const complexity = phase.difficulty || "easy";
  const hours = task.estimatedHours || 4;

  const statusLabel = isCompleted
    ? "Completed"
    : isBlocked
    ? "Blocked"
    : isInProgress
    ? "In Progress"
    : "Not Started";

  const priorityLabel = priority.charAt(0).toUpperCase() + priority.slice(1);
  const difficultyLabel =
    complexity.charAt(0).toUpperCase() + complexity.slice(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex gap-3"
    >
      {/* Timeline Line */}
      {!isLast && (
        <div className="absolute left-[9px] top-5 bottom-0 w-px bg-zinc-200 dark:bg-zinc-800" />
      )}

      {/* Status Icon */}
      <button
        type="button"
        onClick={() => onToggleStatus(phaseIndex, taskIndex)}
        className="relative z-10 flex items-center justify-center w-5 h-5 shrink-0 mt-0.5 rounded-full bg-white dark:bg-zinc-950"
        title="Change status"
      >
        {isCompleted ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
        ) : isBlocked ? (
          <AlertCircle className="w-5 h-5 text-rose-500 dark:text-rose-400" />
        ) : isInProgress ? (
          <Clock className="w-5 h-5 text-amber-500 dark:text-amber-400" />
        ) : (
          <Circle className="w-5 h-5 text-zinc-300 dark:text-zinc-600 hover:text-blue-500 transition-colors" />
        )}
      </button>

      {/* Task Content */}
      <div className={`group flex-1 min-w-0 ${isLast ? "pb-1" : "pb-6"}`}>
        {/* Task Metadata */}
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
            Task {taskIndex + 1}
          </span>

          <span className="text-zinc-300 dark:text-zinc-700">·</span>

          <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
            {hours}h
          </span>
        </div>

        {/* Title + Dropdown Toggle + Delete */}
        <div className="flex items-start gap-2">
          <h3
            className={`flex-1 text-sm font-medium leading-snug ${
              isCompleted
                ? "line-through text-zinc-400 dark:text-zinc-500"
                : "text-zinc-900 dark:text-white"
            }`}
          >
            {task.title}
          </h3>

          <div className="flex items-center gap-1 shrink-0 -mt-1">
            <button
              type="button"
              onClick={onToggleDropdown}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? "Hide task execution guide"
                  : "Show task execution guide"
              }
              title={
                isExpanded
                  ? "Hide execution guide"
                  : "Clarify task & execution steps"
              }
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all ${
                isExpanded
                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  : "text-zinc-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <span className="hidden sm:inline">Guide</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={(e) =>
                onDeleteTask(phase.phaseNumber, task._id || task.title, e)
              }
              className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-rose-500 rounded hover:bg-rose-500/10 transition-all shrink-0"
              title="Delete task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Description */}
        {task.description && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 max-w-2xl">
            {task.description}
          </p>
        )}

        {/* Attributes + Hover Tooltips */}
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          {/* Status */}
          <div className="group/badge relative inline-flex">
            <span
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded cursor-default ${
                isCompleted
                  ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                  : isBlocked
                  ? "text-rose-600 dark:text-rose-400 bg-rose-500/10"
                  : isInProgress
                  ? "text-amber-600 dark:text-amber-400 bg-amber-500/10"
                  : "text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800"
              }`}
            >
              {statusLabel}
            </span>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-zinc-900 dark:bg-zinc-800 rounded-md shadow-lg opacity-0 group-hover/badge:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 border border-zinc-700/60">
              Status: {statusLabel}
            </div>
          </div>

          {/* Priority */}
          <div className="group/badge relative inline-flex">
            <span
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded cursor-default bg-gray-100 dark:bg-zinc-900 ${
                priority === "high"
                  ? "text-blue-600 dark:text-blue-400 bg-blue-500/10"
                  : priority === "medium"
                  ? "text-amber-600 dark:text-amber-400 bg-amber-500/10"
                  : "text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800"
              }`}
            >
              <span className="text-zinc-500 dark:text-zinc-400">Priority: </span>
              {priorityLabel}
            </span>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-zinc-900 dark:bg-zinc-800 rounded-md shadow-lg opacity-0 group-hover/badge:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 border border-zinc-700/60">
              Priority: {priorityLabel}
            </div>
          </div>

          {/* Difficulty */}
          <div className="group/badge relative inline-flex">
            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded cursor-default bg-gray-100 dark:bg-zinc-900">
              <span className="text-zinc-500 dark:text-zinc-400">
                Difficulty:{" "}
              </span>
              {difficultyLabel}
            </span>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-zinc-900 dark:bg-zinc-800 rounded-md shadow-lg opacity-0 group-hover/badge:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 border border-zinc-700/60">
              Difficulty: {difficultyLabel}
            </div>
          </div>

          {/* Hours */}
          <div className="group/badge relative inline-flex">
            <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 cursor-default">
              {hours}h
            </span>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-zinc-900 dark:bg-zinc-800 rounded-md shadow-lg opacity-0 group-hover/badge:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 border border-zinc-700/60">
              Estimated Time: {hours} hours
            </div>
          </div>
        </div>

        {/* Expandable Task Clarification & Execution Guide */}
        <TaskGuideDropdown
          isOpen={isExpanded}
          guideState={guideState}
          onRegenerate={onRegenerateGuide}
        />
      </div>
    </motion.div>
  );
}
