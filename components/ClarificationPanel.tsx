"use client";

import { useState } from "react";
import type { ClarificationQuestion, ClarificationAnswers } from "@/lib/types";

interface ClarificationPanelProps {
  subject: string;
  questions: ClarificationQuestion[];
  onSubmit: (answers: ClarificationAnswers) => void;
  isLoading: boolean;
}

export default function ClarificationPanel({
  subject,
  questions,
  onSubmit,
  isLoading,
}: ClarificationPanelProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const updateAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const allAnswered = questions.every((q) => answers[q.id]?.trim());

  const handleSubmit = () => {
    if (!allAnswered || isLoading) return;
    // Map answers to ClarificationAnswers shape
    const mapped: ClarificationAnswers = {
      skill_level: answers[questions[0]?.id] || "intermediate",
      specific_interests: answers[questions[1]?.id] || subject,
      time_budget: answers[questions[2]?.id] || "30-60 minutes",
      additional_context: questions[3] ? answers[questions[3].id] : undefined,
    };
    onSubmit(mapped);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="text-center mb-8">
        <p className="text-zinc-400 text-sm uppercase tracking-wider mb-2">Researching</p>
        <h2 className="text-2xl font-bold text-zinc-100">{subject}</h2>
        <p className="text-zinc-500 mt-2">Help us find the best videos for you</p>
      </div>

      {questions.map((q) => (
        <div
          key={q.id}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6"
        >
          <p className="text-zinc-200 font-medium mb-4">{q.question}</p>

          {q.type === "multiple_choice" && q.options ? (
            <div className="flex flex-wrap gap-2">
              {q.options.map((option) => (
                <button
                  key={option}
                  onClick={() => updateAnswer(q.id, option)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                    answers[q.id] === option
                      ? "bg-violet-600 text-white border border-violet-500"
                      : "bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-zinc-600"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <textarea
              value={answers[q.id] || ""}
              onChange={(e) => updateAnswer(q.id, e.target.value)}
              placeholder="Type your answer..."
              rows={3}
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors resize-none"
            />
          )}
        </div>
      ))}

      <button
        onClick={handleSubmit}
        disabled={!allAnswered || isLoading}
        className="w-full py-4 bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-semibold rounded-2xl transition-colors flex items-center justify-center gap-2 text-lg"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Starting research...
          </>
        ) : (
          <>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
            Start Research
          </>
        )}
      </button>
    </div>
  );
}
