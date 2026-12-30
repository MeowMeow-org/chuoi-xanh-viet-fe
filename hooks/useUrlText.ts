"use client";

import { useEffect, useRef, useState } from "react";

const readParam = (key: string) =>
  new URLSearchParams(window.location.search).get(key) ?? "";

/**
 * Ô nhập chữ có giá trị nằm trên URL: gõ thì chờ `delay` rồi mới ghi,
 * còn URL đổi từ bên ngoài (Back, link khác) thì ô nhập đổi theo.
 */
export function useUrlText(
  key: string,
  urlValue: string,
  commit: (key: string, value: string) => void,
  delay = 350,
) {
  const [text, setText] = useState(urlValue);
  const synced = useRef(urlValue);

  useEffect(() => {
    if (urlValue === synced.current) return;
    // Next cập nhật useSearchParams trễ hơn URL thật: giá trị cũ tới muộn thì bỏ, khỏi đè chữ đang gõ
    if (readParam(key) !== urlValue) return;
    synced.current = urlValue;
    queueMicrotask(() => setText(urlValue));
  }, [key, urlValue]);

  useEffect(() => {
    const next = text.trim();
    if (next === synced.current) return;
    const t = setTimeout(() => {
      synced.current = next;
      commit(key, next);
    }, delay);
    return () => clearTimeout(t);
  }, [key, text, commit, delay]);

  return [text, setText] as const;
}
