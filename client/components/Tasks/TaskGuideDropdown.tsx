"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2, RefreshCw, Sparkles } from "lucide-react";
import SystemMessage from "../Assistant/SystemMessage";
import { ITaskGuideState } from "./types";

interface TaskGuideDropdownProps {
  isOpen: boolean;
  guideState?: ITaskGuideState;
  onRegenerate: () => void;
}

export default function TaskGuideDropdown({
  isOpen,
  guideState,
  onRegenerate,
}: TaskGuideDropdownProps) {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <div className="mt-3 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 p-3.5 sm:p-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-zinc-200/80 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Task Clarification & Execution Guide</span>
              </div>

              {!guideState?.loading && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                  title="Regenerate task guide"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>

            {/* Body */}
            {guideState?.loading ? (
              <div className="flex items-center gap-2.5 py-4 text-xs text-zinc-500 dark:text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500 shrink-0" />
                <span>
                  Analyzing project context and generating execution steps...
                </span>
              </div>
            ) : guideState?.error ? (
              <div className="flex items-center justify-between gap-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{guideState.error}</span>
                </div>
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-medium shrink-0 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : guideState?.content ? (
              <SystemMessage message={guideState.content} fullWidth />
            ) : null}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
