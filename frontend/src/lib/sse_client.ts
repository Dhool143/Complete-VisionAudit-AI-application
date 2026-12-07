export interface SSEEvent {
    event: string;
    data: unknown;
  }
  
  const API_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8000";
  
  export async function streamAnalysis(
    image: File,
    audio: File | null,
    query: string,
    onEvent: (event: SSEEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
  
    const formData = new FormData();
  
    formData.append("image", image);
    formData.append("query", query);
  
    if (audio) {
      formData.append("audio", audio);
    }
  
    const response = await fetch(
      `${API_URL}/analyze`,
      {
        method: "POST",
        body: formData,
        signal,
      }
    );
  
    if (!response.ok) {
      throw new Error(
        `Backend request failed: ${response.status}`
      );
    }
  
    if (!response.body) {
      throw new Error("No streaming response received.");
    }
  
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
  
    let buffer = "";
    let completed = false;
  
    function processEvent(block: string) {
      let eventType = "message";
      const dataLines: string[] = [];
  
      for (const line of block.split(/\r?\n/)) {
  
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim();
        }
  
        if (line.startsWith("data:")) {
          dataLines.push(
            line.slice(5).replace(/^ /, "")
          );
        }
      }
  
      if (dataLines.length === 0) return;
  
      const data = JSON.parse(dataLines.join("\n"));
  
      if (eventType === "error") {
        throw new Error(
          data.message || "AI analysis failed."
        );
      }
  
      if (eventType === "done") {
        completed = true;
      }
  
      onEvent({
        event: eventType,
        data,
      });
    }
  
    function processBuffer() {
      let separator = /\r?\n\r?\n/.exec(buffer);
  
      while (separator) {
  
        const block = buffer.slice(
          0,
          separator.index
        );
  
        buffer = buffer.slice(
          separator.index + separator[0].length
        );
  
        processEvent(block);
  
        separator = /\r?\n\r?\n/.exec(buffer);
      }
  
      if (buffer.length > 1024 * 1024) {
        throw new Error("Streaming buffer exceeded limit.");
      }
    }
  
    try {
  
      while (true) {
  
        const { done, value } = await reader.read();
  
        if (done) break;
  
        buffer += decoder.decode(value, {
          stream: true,
        });
  
        processBuffer();
      }
  
      buffer += decoder.decode();
  
      processBuffer();
  
      if (buffer.trim()) {
        processEvent(buffer);
      }
  
      if (!completed) {
        throw new Error(
          "Analysis stream ended before completion."
        );
      }
  
    } finally {
  
      try {
        await reader.cancel();
      } finally {
        reader.releaseLock();
      }
  
    }
  }