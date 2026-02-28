"use client";

import { useState } from "react";

interface SearchInputProps {
  onSubmit: (subject: string) => void;
  isLoading: boolean;
}

export default function SearchInput({ onSubmit, isLoading }: SearchInputProps) {
  const [subject, setSubject] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim() && !isLoading) {
      onSubmit(subject.trim());
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="What do you want to learn about?"
          className="w-full px-6 py-4 text-lg bg-zinc-900 border border-zinc-700 rounded-2xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
          disabled={isLoading}
          autoFocus
        />
        <button
          type="submit"
          disabled={!subject.trim() || isLoading}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-medium rounded-xl transition-colors flex items-center gap-2"
        >
          {isLoading ? (
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          )}
          {isLoading ? "Thinking..." : "Research"}
        </button>
      </form>
    </div>
  );
}
