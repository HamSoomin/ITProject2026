(() => {
    const STORAGE_KEY = "ai_v2_selected_conversation_id";

    const createFormEl = document.getElementById("create-conversation-form");
    const titleInputEl = document.getElementById("conversation-title-input");
    const createBtnEl = document.getElementById("create-conversation-btn");
    const conversationListEl = document.getElementById("conversation-list");
    const selectedTitleEl = document.getElementById("selected-conversation-title");
    const turnsContainerEl = document.getElementById("turns-container");
    const errorBannerEl = document.getElementById("error-banner");
    const askFormEl = document.getElementById("ask-form");
    const promptInputEl = document.getElementById("prompt-input");
    const sendBtnEl = document.getElementById("send-prompt-btn");

    let conversations = [];
    let selectedConversationId = null;
    let isBusy = false;

    function setError(message) {
        errorBannerEl.textContent = message || "";
    }

    function setBusyState(busy) {
        isBusy = busy;
        titleInputEl.disabled = busy;
        createBtnEl.disabled = busy;
        promptInputEl.disabled = busy || !selectedConversationId;
        sendBtnEl.disabled = busy || !selectedConversationId;

        const itemButtons = conversationListEl.querySelectorAll("button");
        itemButtons.forEach((btn) => {
            btn.disabled = busy;
        });
    }

    function saveSelectedId(id) {
        try {
            if (id) {
                localStorage.setItem(STORAGE_KEY, String(id));
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (_err) {
            // ストレージ利用不可環境は無視
        }
    }

    function loadSavedId() {
        try {
            return localStorage.getItem(STORAGE_KEY);
        } catch (_err) {
            return null;
        }
    }

    function getSelectedConversation() {
        return conversations.find((item) => String(item.id) === String(selectedConversationId)) || null;
    }

    async function handleDeleteConversationClick(targetId) {
        const targetConv = conversations.find((item) => String(item.id) === String(targetId));
        const label = targetConv ? `「${targetConv.title}」` : "この会話";
        if (!window.confirm(`${label} とその履歴を削除しますか？`)) {
            return;
        }

        setError("");
        setBusyState(true);

        try {
            const { response, data } = await fetchJson(
                `/api/ai/v2/conversations/${encodeURIComponent(targetId)}`,
                { method: "DELETE" }
            );

            if (response.status !== 200) {
                const message = data && data.error ? data.error : "会話の削除に失敗しました。";
                throw new Error(message);
            }

            conversations = conversations.filter((item) => String(item.id) !== String(targetId));

            if (String(selectedConversationId) === String(targetId)) {
                selectedConversationId = conversations.length > 0 ? String(conversations[0].id) : null;
                saveSelectedId(selectedConversationId);
                renderConversations();
                renderHeader();
                if (selectedConversationId) {
                    await loadTurns(selectedConversationId);
                } else {
                    renderTurns([]);
                }
            } else {
                renderConversations();
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "会話の削除に失敗しました。");
        } finally {
            setBusyState(false);
        }
    }

    function renderConversations() {
        conversationListEl.textContent = "";

        if (!conversations.length) {
            const emptyLi = document.createElement("li");
            const emptyP = document.createElement("p");
            emptyP.className = "empty-state";
            emptyP.textContent = "会話はまだありません。";
            emptyLi.appendChild(emptyP);
            conversationListEl.appendChild(emptyLi);
            return;
        }

        conversations.forEach((conv) => {
            const li = document.createElement("li");
            li.className = "conversation-item-row";

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "conversation-item-btn";
            if (String(conv.id) === String(selectedConversationId)) {
                btn.classList.add("active");
            }
            btn.textContent = conv.title;
            btn.disabled = isBusy;
            btn.addEventListener("click", () => {
                if (isBusy) return;
                selectConversation(String(conv.id));
            });

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "conversation-delete-btn";
            delBtn.textContent = "×";
            delBtn.setAttribute("aria-label", `${conv.title} を削除`);
            delBtn.disabled = isBusy;
            delBtn.addEventListener("click", async (event) => {
                event.stopPropagation();
                if (isBusy) return;
                await handleDeleteConversationClick(String(conv.id));
            });

            li.appendChild(btn);
            li.appendChild(delBtn);
            conversationListEl.appendChild(li);
        });
    }

    function renderHeader() {
        const current = getSelectedConversation();
        if (!current) {
            selectedTitleEl.textContent = "会話を選択してください";
            promptInputEl.disabled = true;
            sendBtnEl.disabled = true;
            return;
        }

        selectedTitleEl.textContent = current.title;
        promptInputEl.disabled = isBusy;
        sendBtnEl.disabled = isBusy;
    }

    function renderTurns(turns) {
        turnsContainerEl.textContent = "";

        if (!selectedConversationId) {
            const p = document.createElement("p");
            p.className = "empty-state";
            p.textContent = "会話を作成または選択すると履歴が表示されます。";
            turnsContainerEl.appendChild(p);
            return;
        }

        if (!turns || turns.length === 0) {
            const p = document.createElement("p");
            p.className = "empty-state";
            p.textContent = "まだメッセージはありません。最初の質問を送信してください。";
            turnsContainerEl.appendChild(p);
            return;
        }

        turns.forEach((turn) => {
            const group = document.createElement("div");
            group.className = "turn-group";

            const userBubble = document.createElement("div");
            userBubble.className = "message user";
            userBubble.textContent = turn.user_prompt;

            const aiBubble = document.createElement("div");
            aiBubble.className = "message assistant";
            aiBubble.textContent = turn.ai_response;

            group.appendChild(userBubble);
            group.appendChild(aiBubble);
            turnsContainerEl.appendChild(group);
        });

        turnsContainerEl.scrollTop = turnsContainerEl.scrollHeight;
    }

    async function fetchJson(url, options) {
        const response = await fetch(url, options);
        let data = null;
        try {
            data = await response.json();
        } catch (_err) {
            data = null;
        }
        return { response, data };
    }

    async function loadTurns(conversationId) {
        if (!conversationId) {
            renderTurns([]);
            return;
        }

        const { response, data } = await fetchJson(
            `/api/ai/v2/conversations/${encodeURIComponent(conversationId)}/turns`
        );

        if (response.status !== 200 || !data || !Array.isArray(data.items)) {
            const message = data && data.error ? data.error : "会話履歴の取得に失敗しました。";
            throw new Error(message);
        }

        renderTurns(data.items);
    }

    async function selectConversation(conversationId) {
        selectedConversationId = conversationId;
        saveSelectedId(conversationId);
        renderConversations();
        renderHeader();
        setError("");
        setBusyState(true);

        try {
            await loadTurns(conversationId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "会話履歴の取得に失敗しました。");
        } finally {
            setBusyState(false);
        }
    }

    async function loadConversationsAndRestore() {
        setBusyState(true);
        setError("");

        try {
            const { response, data } = await fetchJson("/api/ai/v2/conversations");
            if (response.status !== 200 || !data || !Array.isArray(data.items)) {
                const message = data && data.error ? data.error : "会話一覧の取得に失敗しました。";
                throw new Error(message);
            }

            conversations = data.items;
            const savedId = loadSavedId();
            const matched = conversations.find((c) => String(c.id) === String(savedId));

            if (matched) {
                selectedConversationId = String(matched.id);
            } else if (conversations.length > 0) {
                selectedConversationId = String(conversations[0].id);
            } else {
                selectedConversationId = null;
            }

            saveSelectedId(selectedConversationId);
            renderConversations();
            renderHeader();

            if (selectedConversationId) {
                await loadTurns(selectedConversationId);
            } else {
                renderTurns([]);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "初期データの読み込みに失敗しました。");
        } finally {
            setBusyState(false);
        }
    }

    createFormEl.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (isBusy) return;

        const title = titleInputEl.value.trim();
        if (!title) {
            setError("会話名を入力してください。");
            return;
        }

        setError("");
        setBusyState(true);

        try {
            const { response, data } = await fetchJson("/api/ai/v2/conversations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title }),
            });

            if (response.status !== 201 || !data || !data.item) {
                const message = data && data.error ? data.error : "会話の作成に失敗しました。";
                throw new Error(message);
            }

            titleInputEl.value = "";
            conversations = [data.item, ...conversations];
            selectedConversationId = String(data.item.id);
            saveSelectedId(selectedConversationId);
            renderConversations();
            renderHeader();
            renderTurns([]);
        } catch (err) {
            setError(err instanceof Error ? err.message : "会話の作成に失敗しました。");
        } finally {
            setBusyState(false);
        }
    });

    askFormEl.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (isBusy) return;

        if (!selectedConversationId) {
            setError("先に会話を作成または選択してください。");
            return;
        }

        const prompt = promptInputEl.value.trim();
        if (!prompt) {
            setError("質問文を入力してください。");
            return;
        }

        setError("");
        setBusyState(true);

        try {
            const { response, data } = await fetchJson(
                `/api/ai/v2/conversations/${encodeURIComponent(selectedConversationId)}/turns`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ prompt }),
                }
            );

            if (response.status !== 201 || !data || !data.item) {
                const message = data && data.error ? data.error : "質問の送信に失敗しました。";
                throw new Error(message);
            }

            promptInputEl.value = "";
            await loadTurns(selectedConversationId);
        } catch (err) {
            // 失敗時は入力欄（promptInputEl.value）をそのまま保持する
            setError(err instanceof Error ? err.message : "質問の送信に失敗しました。");
        } finally {
            setBusyState(false);
        }
    });

    loadConversationsAndRestore();
})();
