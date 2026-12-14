document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("ai-form");
    const promptInput = document.getElementById("ai-prompt");
    const submitButton = document.getElementById("ai-submit");
    const statusEl = document.getElementById("ai-status");
    const messagesEl = document.getElementById("ai-messages");
    const emptyEl = document.getElementById("ai-empty");

    if (!form || !promptInput || !submitButton || !statusEl || !messagesEl) {
        return;
    }

    function appendMessage(role, text) {
        if (emptyEl) {
            emptyEl.remove();
        }

        const row = document.createElement("div");
        row.className = `message-row ${role}`;

        const label = document.createElement("span");
        label.className = "message-label";
        label.textContent = role === "user" ? "あなた" : role === "error" ? "エラー" : "AI";

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.textContent = text;

        row.appendChild(label);
        row.appendChild(bubble);
        messagesEl.appendChild(row);
        messagesEl.scrollTop = messagesEl.scrollHeight;

        return bubble;
    }

    promptInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const prompt = promptInput.value.trim();
        if (!prompt) {
            statusEl.textContent = "質問文を入力してください。";
            statusEl.classList.add("is-error");
            return;
        }

        appendMessage("user", prompt);
        promptInput.value = "";
        submitButton.disabled = true;
        statusEl.textContent = "回答を生成中...";
        statusEl.classList.remove("is-error");

        const thinkingBubble = appendMessage("ai", "考え中...");

        try {
            const response = await fetch("/ai/ask", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ prompt }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                thinkingBubble.parentElement.className = "message-row error";
                thinkingBubble.parentElement.querySelector(".message-label").textContent = "エラー";
                thinkingBubble.textContent = data.error || "エラーが発生しました。";
                statusEl.textContent = "";
                return;
            }

            thinkingBubble.textContent = data.answer || "";
            statusEl.textContent = "";
        } catch (_error) {
            thinkingBubble.parentElement.className = "message-row error";
            thinkingBubble.parentElement.querySelector(".message-label").textContent = "エラー";
            thinkingBubble.textContent = "通信エラーが発生しました。";
            statusEl.textContent = "";
        } finally {
            submitButton.disabled = false;
            promptInput.focus();
        }
    });
});
