import mongoose from "mongoose";
import { Project } from "../models/project.model";
import { TechStack, ITechItem } from "../models/techStack.model";
import { Architecture } from "../models/architecture.model";
import { Roadmap } from "../models/roadmap.model";
import { chatService } from "./assistant.service";

export interface TaskGuideRequest {
  projectId?: string;
  roadmapId?: string;
  phaseNumber?: number;
  phaseTitle?: string;
  phaseDescription?: string;
  phaseDifficulty?: string;
  taskId?: string;
  taskTitle: string;
  taskDescription?: string;
  estimatedHours?: number;
  priority?: string;
  status?: string;
  dependencies?: string[];
  forceRegenerate?: boolean;
}

export interface TaskGuideResult {
  markdown: string;
  cached: boolean;
}

const TASK_GUIDE_SYSTEM_PROMPT = `You are a Senior Software Architect and Technical Lead helping a developer understand and execute a specific project task.

CRITICAL RESPONSE RULES:
1. Respond ONLY in clean, well-structured GitHub-flavored Markdown.
2. Tailor every recommendation to the provided Project Context (project type, experience level, tech stack, architecture components, and phase).
3. Keep the response practical, actionable, and concise—no filler or generic preambles.
4. DO NOT output internal safety assessment lines or <think>...</think> tags.
5. Structure your Markdown response using these exact sections:

### Task Clarification
A clear 2-3 sentence explanation of what this task accomplishes and why it matters in this project.

### Execution Steps
1. Numbered, concrete step-by-step instructions on how to implement/complete the task using the project's actual tech stack.
2. Include brief code/command examples in fenced code blocks only when directly helpful.

### Technical Context & Components
- Bullet list of the relevant tech stack tools, architecture nodes/services, or dependencies involved.

### Definition of Done
- Short checklist (\`- [ ]\`) of concrete verification criteria to confirm the task is complete.`;

function formatTechCategory(label: string, items?: ITechItem[]): string | null {
  if (!items || items.length === 0) return null;
  const names = items.map((item) => item.name).filter(Boolean);
  if (names.length === 0) return null;
  return `- **${label}**: ${names.join(", ")}`;
}

export class TaskGuideService {
  /**
   * Builds a concise system context block from Project, TechStack, Architecture, and Roadmap.
   */
  private async buildProjectSystemContext(input: TaskGuideRequest): Promise<string> {
    let resolvedProjectId = input.projectId;

    if (!resolvedProjectId && input.roadmapId && mongoose.Types.ObjectId.isValid(input.roadmapId)) {
      const roadmapDoc = await Roadmap.findById(input.roadmapId).select("projectId").lean();
      if (roadmapDoc?.projectId) {
        resolvedProjectId = String(roadmapDoc.projectId);
      }
    }

    if (!resolvedProjectId || !mongoose.Types.ObjectId.isValid(resolvedProjectId)) {
      return "No additional project system context available.";
    }

    const projectObjectId = new mongoose.Types.ObjectId(resolvedProjectId);

    const [project, techStack, architecture, roadmap] = await Promise.all([
      Project.findById(projectObjectId)
        .select("name description type experienceLevel status")
        .lean(),
      TechStack.findOne({ projectId: projectObjectId }).lean(),
      Architecture.findOne({ projectId: projectObjectId })
        .select("nodes edges")
        .lean(),
      Roadmap.findOne({ projectId: projectObjectId })
        .select("phases.phaseNumber phases.title phases.description phases.difficulty phases.tasks.title")
        .lean(),
    ]);

    const sections: string[] = [];

    if (project) {
      sections.push(
        [
          "## Project Overview",
          `- **Name**: ${project.name}`,
          `- **Type**: ${project.type}`,
          `- **Experience Level**: ${project.experienceLevel}`,
          `- **Status**: ${project.status}`,
          `- **Description**: ${project.description}`,
        ].join("\n")
      );
    }

    if (techStack) {
      const stackLines = [
        formatTechCategory("Frontend", techStack.frontend),
        formatTechCategory("Backend", techStack.backend),
        formatTechCategory("Database", techStack.database),
        formatTechCategory("Authentication", techStack.authentication),
        formatTechCategory("Other Services", techStack.otherServices),
      ].filter((line): line is string => Boolean(line));

      if (stackLines.length > 0) {
        sections.push(["## Tech Stack", ...stackLines].join("\n"));
      }
    }

    if (architecture && Array.isArray(architecture.nodes) && architecture.nodes.length > 0) {
      const nodeSummaries = architecture.nodes.slice(0, 15).map((node) => {
        const tech = node.data?.technology
          ? ` (${node.data.technology})`
          : node.data?.technologies?.length
          ? ` (${node.data.technologies.join(", ")})`
          : "";
        return `- ${node.data?.label || node.id} [${node.data?.category || node.type}]${tech}`;
      });

      sections.push(["## System Architecture Components", ...nodeSummaries].join("\n"));
    }

    if (roadmap && Array.isArray(roadmap.phases) && input.phaseNumber !== undefined) {
      const currentPhase = roadmap.phases.find(
        (p) => Number(p.phaseNumber) === Number(input.phaseNumber)
      );
      if (currentPhase) {
        const siblingTitles = (currentPhase.tasks || [])
          .map((t) => t.title)
          .filter((t) => t && t !== input.taskTitle)
          .slice(0, 6);

        const phaseLines = [
          "## Current Roadmap Phase",
          `- **Phase ${currentPhase.phaseNumber}**: ${currentPhase.title} (${currentPhase.difficulty})`,
          `- **Phase Goal**: ${currentPhase.description}`,
        ];
        if (siblingTitles.length > 0) {
          phaseLines.push(`- **Other Tasks in Phase**: ${siblingTitles.join("; ")}`);
        }
        sections.push(phaseLines.join("\n"));
      }
    }

    return sections.length > 0
      ? sections.join("\n\n")
      : "No additional project system context available.";
  }

  /**
   * Finds the target roadmap document and task subdocument for caching/persistence.
   */
  private async findRoadmapAndTask(input: TaskGuideRequest) {
    let roadmapDoc = null;

    if (input.roadmapId && mongoose.Types.ObjectId.isValid(input.roadmapId)) {
      roadmapDoc = await Roadmap.findById(input.roadmapId);
    } else if (input.projectId && mongoose.Types.ObjectId.isValid(input.projectId)) {
      roadmapDoc = await Roadmap.findOne({
        projectId: new mongoose.Types.ObjectId(input.projectId),
      });
    }

    if (!roadmapDoc) return { roadmapDoc: null, targetTask: null };

    const phasesToSearch =
      input.phaseNumber !== undefined
        ? roadmapDoc.phases.filter(
            (p) => Number(p.phaseNumber) === Number(input.phaseNumber)
          )
        : roadmapDoc.phases;

    for (const phase of phasesToSearch) {
      const found = phase.tasks.find((t) => {
        if (input.taskId && t._id && String(t._id) === String(input.taskId)) {
          return true;
        }
        return t.title.trim() === input.taskTitle.trim();
      });
      if (found) {
        return { roadmapDoc, targetTask: found };
      }
    }

    return { roadmapDoc, targetTask: null };
  }

  /**
   * Generates (or returns cached) markdown clarification and execution guide for a task.
   */
  public async generateTaskGuide(
    input: TaskGuideRequest
  ): Promise<TaskGuideResult> {
    const { roadmapDoc, targetTask } = await this.findRoadmapAndTask(input);

    // Return persisted guide from DB if available and not forcing regeneration
    if (!input.forceRegenerate && targetTask?.guide && targetTask.guide.trim().length > 0) {
      return {
        markdown: targetTask.guide,
        cached: true,
      };
    }

    const systemContext = await this.buildProjectSystemContext(input);

    const taskDetails = [
      "## Target Task",
      `- **Title**: ${input.taskTitle}`,
      input.taskDescription ? `- **Description**: ${input.taskDescription}` : null,
      input.phaseTitle
        ? `- **Phase**: ${input.phaseNumber ? `Phase ${input.phaseNumber} — ` : ""}${input.phaseTitle}`
        : null,
      input.phaseDifficulty ? `- **Difficulty**: ${input.phaseDifficulty}` : null,
      input.priority ? `- **Priority**: ${input.priority}` : null,
      input.estimatedHours ? `- **Estimated Effort**: ${input.estimatedHours}h` : null,
      input.status ? `- **Current Status**: ${input.status}` : null,
      input.dependencies && input.dependencies.length > 0
        ? `- **Dependencies**: ${input.dependencies.join(", ")}`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    const userPrompt = `${systemContext}\n\n${taskDetails}\n\nClarify what this task requires and explain step-by-step how to execute it for this specific project.`;

    const markdown = await chatService.getResponse(
      [{ role: "user", content: userPrompt }],
      TASK_GUIDE_SYSTEM_PROMPT
    );

    // Persist generated guide to MongoDB so future opens don't re-invoke the LLM
    if (roadmapDoc && targetTask && markdown) {
      targetTask.guide = markdown;
      roadmapDoc.markModified("phases");
      await roadmapDoc.save();
    }

    return {
      markdown,
      cached: false,
    };
  }
}

export const taskGuideService = new TaskGuideService();
