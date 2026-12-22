(() => {
    const statusEl = document.getElementById("status");
    const formEl = document.getElementById("chat-form");
    const usernameEl = document.getElementById("username");
    const messageEl = document.getElementById("message");
    const leaveBtn = document.getElementById("leave-btn");
    const listEl = document.getElementById("messages");

    const storageKey = "chat_v1_client_key";
    let clientKey = sessionStorage.getItem(storageKey);
    if (!clientKey) {
        clientKey = crypto.randomUUID();
        sessionStorage.setItem(storageKey, clientKey);
    }

    const seenIds = new Set();

    function appendMessage(row) {
        if (!row || seenIds.has(row.id)) return;
        seenIds.add(row.id);

        const li = document.createElement("li");
        const author = document.createElement("strong");
        author.textContent = `${row.username}: `;
        const body = document.createElement("span");
        body.textContent = row.message;
        li.append(author, body);
        listEl.appendChild(li);
    }

    const socket = io({ transports: ["websocket"] });

    function joinRoom() {
        socket.emit("chat:join", { clientKey }, (res) => {
            if (!res?.ok) {
                statusEl.textContent =
                    res?.reason === "FULL"
                        ? "満席です（最大5名）"
                        : "入室できませんでした";
                return;
            }
            statusEl.textContent = "入室中";
            listEl.innerHTML = "";
            seenIds.clear();
            for (const row of res.messages || []) {
                appendMessage(row);
            }
        });
    }

    socket.on("connect", joinRoom);
    socket.on("disconnect", () => {
        statusEl.textContent = "切断中（再接続待ち）";
    });
    socket.on("chat:message", appendMessage);

    formEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const username = usernameEl.value.trim();
        const message = messageEl.value.trim();
        if (!username || !message) return;

        socket.emit("chat:send", { username, message }, (res) => {
            if (!res?.ok) {
                statusEl.textContent = `送信失敗: ${res?.error || "ERROR"}`;
                return;
            }
            messageEl.value = "";
        });
    });

    leaveBtn.addEventListener("click", () => {
        socket.emit("chat:leave", {}, () => {
            statusEl.textContent = "退出しました";
        });
    });
})();
