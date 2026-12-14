"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ListTodo, Plus, AlertCircle } from "lucide-react";
import TaskItem from "./TaskItem";
import AddTaskModal from "./AddTaskModal";
import {
  IRoadmapFull,
  IRoadmapPhaseData,
  ITaskGuideState,
  ITaskItem,
  getAuthToken,
  getBackendUrl,
} from "./types";

export type { ITaskItem, IRoadmapPhaseData, IRoadmapFull };

interface TasksComponentProps {
  projectId: string;
}

function getTaskKey(
  phase: IRoadmapPhaseData,
  task: ITaskItem,
  phaseIndex: number,
  taskIndex: number
): string {
  return task._id || `${phase._id || phaseIndex}-${taskIndex}-${task.title}`;
}

export default function TasksComponent({ projectId }: TasksComponentProps) {
  const [roadmap, setRoadmap] = useState<IRoadmapFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Per-task dropdown expansion & lazy AI guide cache
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>(
    {}
  );
  const [taskGuides, setTaskGuides] = useState<Record<string, ITaskGuideState>>(
    {}
  );

  // Add Task Modal
  const [activePhaseForModal, setActivePhaseForModal] =
    useState<IRoadmapPhaseData | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newHours, setNewHours] = useState(4);
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high">(
    "high"
  );
  const [newStatus, setNewStatus] = useState<
    "not_started" | "in_progress" | "completed" | "blocked"
  >("not_started");
  const [submittingTask, setSubmittingTask] = useState(false);

  // Fetch Roadmap
  const fetchTasksData = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      const backendUrl = getBackendUrl();

      const res = await fetch(`${backendUrl}/roadmaps/${projectId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const json = await res.json();

      if (res.ok && json.success && json.data) {
        setRoadmap(json.data);
      } else {
        setError(json.message || "Failed to load tasks.");
      }
    } catch (err) {
      console.error("Tasks fetch error:", err);
      setError("Failed to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchTasksData();
  }, [fetchTasksData]);

  // Fetch AI task clarification & execution guide from server
  const fetchTaskGuide = useCallback(
    async (
      taskKey: string,
      phase: IRoadmapPhaseData,
      task: ITaskItem,
      forceRegenerate = false
    ) => {
      setTaskGuides((prev) => ({
        ...prev,
        [taskKey]: {
          loading: true,
          content: prev[taskKey]?.content || task.guide || null,
          error: null,
        },
      }));

      try {
        const token = getAuthToken();
        const backendUrl = getBackendUrl();

        const res = await fetch(`${backendUrl}/tasks/guide`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            projectId,
            roadmapId: roadmap?._id,
            phaseNumber: phase.phaseNumber,
            phaseTitle: phase.title,
            phaseDescription: phase.description,
            phaseDifficulty: phase.difficulty,
            taskId: task._id,
            taskTitle: task.title,
            taskDescription: task.description,
            estimatedHours: task.estimatedHours,
            priority: task.priority,
            status: task.status,
            dependencies: task.dependencies,
            forceRegenerate,
          }),
        });

        const json = await res.json();

        if (res.ok && json.success && json.data?.markdown) {
          const markdown = json.data.markdown as string;

          setTaskGuides((prev) => ({
            ...prev,
            [taskKey]: {
              loading: false,
              content: markdown,
              error: null,
            },
          }));

          // Keep roadmap state in sync with persisted task guide
          setRoadmap((prevRoadmap) => {
            if (!prevRoadmap) return prevRoadmap;
            return {
              ...prevRoadmap,
              phases: prevRoadmap.phases.map((p) => {
                if (p.phaseNumber !== phase.phaseNumber) return p;
                return {
                  ...p,
                  tasks: p.tasks.map((t) => {
                    const matches =
                      (task._id && t._id && t._id === task._id) ||
                      t.title === task.title;
                    return matches ? { ...t, guide: markdown } : t;
                  }),
                };
              }),
            };
          });
        } else {
          setTaskGuides((prev) => ({
            ...prev,
            [taskKey]: {
              loading: false,
              content: null,
              error: json.message || "Failed to generate task guide.",
            },
          }));
        }
      } catch (err) {
        console.error("Task guide fetch error:", err);
        setTaskGuides((prev) => ({
          ...prev,
          [taskKey]: {
            loading: false,
            content: null,
            error: "Failed to connect to server for task guide.",
          },
        }));
      }
    },
    [projectId, roadmap?._id]
  );

  // Only generate task info when user clicks the dropdown and no saved guide exists yet
  const handleToggleTaskDropdown = (
    taskKey: string,
    phase: IRoadmapPhaseData,
    task: ITaskItem
  ) => {
    const willOpen = !expandedTasks[taskKey];

    setExpandedTasks((prev) => ({
      ...prev,
      [taskKey]: willOpen,
    }));

    if (willOpen) {
      const existing = taskGuides[taskKey];
      const hasSavedGuide = Boolean(task.guide && task.guide.trim().length > 0);
      if (!hasSavedGuide && !existing?.content && !existing?.loading) {
        fetchTaskGuide(taskKey, phase, task, false);
      }
    }
  };

  // Cycle: not_started -> in_progress -> completed -> blocked -> not_started
  const toggleTaskStatus = async (phaseIndex: number, taskIndex: number) => {
    if (!roadmap) return;

    const updatedPhases = [...roadmap.phases];
    const targetTask = updatedPhases[phaseIndex].tasks[taskIndex];

    const nextStatus =
      targetTask.status === "not_started"
        ? "in_progress"
        : targetTask.status === "in_progress"
        ? "completed"
        : targetTask.status === "completed"
        ? "blocked"
        : "not_started";

    targetTask.status = nextStatus;

    const allTasks = updatedPhases.flatMap((phase) => phase.tasks || []);
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(
      (task) => task.status === "completed"
    ).length;
    const inProgressTasks = allTasks.filter(
      (task) => task.status === "in_progress"
    ).length;
    const blockedTasks = allTasks.filter(
      (task) => task.status === "blocked"
    ).length;
    const notStartedTasks =
      totalTasks - completedTasks - inProgressTasks - blockedTasks;
    const progress =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    setRoadmap({
      ...roadmap,
      phases: updatedPhases,
      statistics: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        notStartedTasks,
        blockedTasks,
        progress,
      },
    });

    try {
      const token = getAuthToken();
      const backendUrl = getBackendUrl();

      await fetch(`${backendUrl}/roadmaps/${roadmap._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ phases: updatedPhases }),
      });
    } catch (err) {
      console.error("Failed to sync task status:", err);
    }
  };

  // Add Task
  const handleAddTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !activePhaseForModal || !roadmap) return;

    setSubmittingTask(true);

    try {
      const token = getAuthToken();
      const backendUrl = getBackendUrl();

      const res = await fetch(
        `${backendUrl}/tasks/roadmap/${roadmap._id}/phase/${activePhaseForModal.phaseNumber}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newDescription.trim(),
            estimatedHours: Number(newHours) || 4,
            priority: newPriority,
            status: newStatus,
          }),
        }
      );

      const json = await res.json();

      if (res.ok && json.success && json.roadmap) {
        setRoadmap(json.roadmap);
        setActivePhaseForModal(null);
        setNewTitle("");
        setNewDescription("");
        setNewHours(4);
        setNewPriority("high");
        setNewStatus("not_started");
      } else {
        alert(json.message || "Failed to add task.");
      }
    } catch (err) {
      console.error("Add task error:", err);
      alert("Error submitting new task.");
    } finally {
      setSubmittingTask(false);
    }
  };

  // Delete Task
  const handleDeleteTask = async (
    phaseNumber: number,
    taskIdOrTitle: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!roadmap) return;

    try {
      const token = getAuthToken();
      const backendUrl = getBackendUrl();

      const res = await fetch(
        `${backendUrl}/tasks/roadmap/${roadmap._id}/phase/${phaseNumber}/task/${encodeURIComponent(
          taskIdOrTitle
        )}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const json = await res.json();

      if (res.ok && json.success && json.roadmap) {
        setRoadmap(json.roadmap);
      }
    } catch (err) {
      console.error("Delete task error:", err);
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="p-4 max-w-4xl mx-auto space-y-5 animate-pulse">
        <div className="h-6 w-24 bg-zinc-200 dark:bg-zinc-800 rounded" />

        <div className="space-y-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-3">
              <div className="w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-800 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="h-3 w-64 bg-zinc-100 dark:bg-zinc-900 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error
  if (error || !roadmap) {
    return (
      <div className="p-6 max-w-md mx-auto text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          Failed to load tasks
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{error}</p>
        <button
          onClick={fetchTasksData}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const phases = roadmap.phases || [];

  return (
    <div className="p-3 sm:p-5 max-w-4xl mx-auto mt-6 space-y-6 text-zinc-900 dark:text-zinc-100">
      {/* Page Header */}
      <div className="flex items-center gap-2">
        <ListTodo className="w-5 h-5 text-blue-500" />
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          Tasks
        </h1>
      </div>

      {/* Phases */}
      <div className="space-y-8">
        {phases.map((phase, pIndex) => {
          const tasks = phase.tasks || [];
          const completedCount = tasks.filter(
            (task) => task.status === "completed"
          ).length;
          const phasePct =
            tasks.length > 0
              ? Math.round((completedCount / tasks.length) * 100)
              : 0;

          return (
            <section
              key={phase._id || `phase-${pIndex}`}
              className="space-y-3"
            >
              {/* Phase Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300 shrink-0">
                    {phase.phaseNumber || pIndex + 1}
                  </span>

                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                    {phase.title}
                  </h2>

                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    {phasePct}%
                  </span>
                </div>

                <button
                  onClick={() => setActivePhaseForModal(phase)}
                  className="flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-blue-500 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>

              {/* Tasks */}
              {tasks.length === 0 ? (
                <div className="ml-7 py-2 text-[11px] text-zinc-400">
                  No tasks in this phase yet.
                </div>
              ) : (
                <div className="relative ml-2">
                  {tasks.map((task, tIndex) => {
                    const taskKey = getTaskKey(phase, task, pIndex, tIndex);
                    const effectiveGuideState: ITaskGuideState | undefined =
                      taskGuides[taskKey] ||
                      (task.guide
                        ? { loading: false, content: task.guide, error: null }
                        : undefined);

                    return (
                      <TaskItem
                        key={taskKey}
                        task={task}
                        phase={phase}
                        phaseIndex={pIndex}
                        taskIndex={tIndex}
                        isLast={tIndex === tasks.length - 1}
                        isExpanded={Boolean(expandedTasks[taskKey])}
                        guideState={effectiveGuideState}
                        onToggleStatus={toggleTaskStatus}
                        onDeleteTask={handleDeleteTask}
                        onToggleDropdown={() =>
                          handleToggleTaskDropdown(taskKey, phase, task)
                        }
                        onRegenerateGuide={() =>
                          fetchTaskGuide(taskKey, phase, task, true)
                        }
                      />
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add Task Modal */}
      <AddTaskModal
        activePhase={activePhaseForModal}
        newTitle={newTitle}
        newDescription={newDescription}
        newHours={newHours}
        newPriority={newPriority}
        newStatus={newStatus}
        submittingTask={submittingTask}
        onClose={() => setActivePhaseForModal(null)}
        onSubmit={handleAddTaskSubmit}
        onTitleChange={setNewTitle}
        onDescriptionChange={setNewDescription}
        onHoursChange={setNewHours}
        onPriorityChange={setNewPriority}
        onStatusChange={setNewStatus}
      />
    </div>
  );
}
