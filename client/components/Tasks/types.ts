export interface ITaskItem {
  _id?: string;
  title: string;
  description?: string;
  order?: number;
  estimatedHours?: number;
  priority?: "low" | "medium" | "high";
  status: "not_started" | "in_progress" | "completed" | "blocked";
  dependencies?: string[];
  guide?: string | null;
  startDateTime?: Date | string | null;
  completionDateTime?: Date | string | null;
}

export interface IRoadmapPhaseData {
  _id?: string;
  phaseNumber: number;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  order: number;
  tasks: ITaskItem[];
}

export interface IRoadmapFull {
  _id: string;
  projectId: string;
  phases: IRoadmapPhaseData[];
  statistics: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    notStartedTasks: number;
    blockedTasks: number;
    progress: number;
  };
}

export interface ITaskGuideState {
  loading: boolean;
  content: string | null;
  error: string | null;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;

  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop()?.split(";").shift() || null;
    }
    return null;
  };

  return getCookie("token") || getCookie("auth_token") || getCookie("jwt");
}

export function getBackendUrl(): string {
  return process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000/api";
}
