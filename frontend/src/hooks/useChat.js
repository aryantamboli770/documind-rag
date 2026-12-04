import { useCallback, useRef, useState } from 'react';
import { sendChat } from '../api/client';

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useChat({ selectedDocIds, onPodUpdate } = {}) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastAttemptRef = useRef(null);

  const submitQuestion = useCallback(
    async (rawQuestion, { isRetry = false } = {}) => {
      const question = rawQuestion.trim();
      if (question.length < 2 || question.length > 1500 || isLoading) {
        return;
      }

      let historyMessages = messages;
      if (!isRetry) {
        const userMessage = {
          id: createId(),
          role: 'user',
          content: question,
        };
        historyMessages = messages;
        setMessages((prev) => [...prev, userMessage]);
        lastAttemptRef.current = { question, historySnapshot: historyMessages };
      } else if (lastAttemptRef.current) {
        historyMessages = lastAttemptRef.current.historySnapshot;
      }

      const historyPayload = historyMessages.slice(-4).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
      }));

      setIsLoading(true);
      setError(null);

      try {
        const data = await sendChat({
          question,
          docIds: selectedDocIds,
          history: historyPayload,
        });

        onPodUpdate?.(data?.served_by);

        const assistantMessage = {
          id: createId(),
          role: 'assistant',
          content: data?.answer || '',
          citations: Array.isArray(data?.citations) ? data.citations : [],
          grounded: Boolean(data?.grounded),
          servedBy: data?.served_by || '',
        };

        setMessages((prev) => [...prev, assistantMessage]);
        lastAttemptRef.current = null;
      } catch (err) {
        setError({
          message: err.message || 'The AI is busy right now. Please try again in a moment.',
          retryable: err.retryable !== false,
          question,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages, onPodUpdate, selectedDocIds]
  );

  const retryLast = useCallback(() => {
    if (lastAttemptRef.current?.question) {
      submitQuestion(lastAttemptRef.current.question, { isRetry: true });
    }
  }, [submitQuestion]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
    lastAttemptRef.current = null;
  }, []);

  return {
    messages,
    isLoading,
    error,
    submitQuestion,
    retryLast,
    clearChat,
  };
}
