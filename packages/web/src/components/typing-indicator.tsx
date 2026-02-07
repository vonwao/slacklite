'use client';

interface TypingUser {
  userId: string;
  displayName: string;
}

export function TypingIndicator({ typingUsers }: { typingUsers: TypingUser[] }) {
  if (typingUsers.length === 0) return null;

  const names = typingUsers.map((u) => u.displayName);
  let text: string;
  if (names.length === 1) {
    text = `${names[0]} is typing`;
  } else if (names.length === 2) {
    text = `${names[0]} and ${names[1]} are typing`;
  } else {
    text = `${names[0]} and ${names.length - 1} others are typing`;
  }

  return (
    <div className="px-6 pb-1 h-5">
      <span className="text-xs text-muted-foreground">
        <span className="inline-flex gap-0.5 mr-1">
          <span className="animate-bounce" style={{ animationDelay: '0ms' }}>&bull;</span>
          <span className="animate-bounce" style={{ animationDelay: '150ms' }}>&bull;</span>
          <span className="animate-bounce" style={{ animationDelay: '300ms' }}>&bull;</span>
        </span>
        {text}
      </span>
    </div>
  );
}
