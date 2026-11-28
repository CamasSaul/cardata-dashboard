"use client";

// Re-export all Tremor components as client components so they can be
// used from React Server Components. Tremor v3 components rely on React
// context; a "use client" boundary here keeps them out of the server graph.
export * from "@tremor/react";
