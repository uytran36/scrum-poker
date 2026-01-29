"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { makeRoomCode } from "../../lib/id";

export default function NewRoomPage() {
  const router = useRouter();

  useEffect(() => {
    const code = makeRoomCode();
    router.replace(`/room/${code}`);
  }, [router]);

  return (
    <div className="min-h-screen grid place-items-center bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="sp-panel">Creating room…</div>
    </div>
  );
}
