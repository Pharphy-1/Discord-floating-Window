/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import * as WebpackCommon from "@webpack/common";

const {
    ChannelStore,
    FluxDispatcher,
    MessageActions,
    MessageStore,
    React,
    RestAPI,
    UserStore,
    useEffect,
    useRef,
    useState,
} = WebpackCommon;

const PrivateChannelSortStore = findByPropsLazy("getPrivateChannelIds");
const ReactDOMClientLazy = findByPropsLazy("createRoot", "hydrateRoot");

const STYLES = `
.dm-toggle-btn {
    position: fixed !important;
    top: 6px !important;
    left: 76px !important;
    z-index: 2147483647 !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    visibility: visible !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    -webkit-app-region: no-drag !important;
    background-color: #5865f2 !important;
    background: #5865f2 !important;
    color: #ffffff !important;
    border: none !important;
    border-radius: 6px !important;
    padding: 3px 10px !important;
    font-weight: 600 !important;
    font-size: 12px !important;
    line-height: 16px !important;
    cursor: pointer !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45) !important;
    transition: background-color 0.15s ease !important;
}

.dm-toggle-btn:hover {
    background-color: #4752c4 !important;
    background: #4752c4 !important;
}

.dm-dock {
    position: fixed !important;
    width: 340px !important;
    height: 430px !important;
    background-color: #2b2d31 !important;
    border: 1px solid #1e1f22 !important;
    border-radius: 10px !important;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5) !important;
    z-index: 2147483647 !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    color: #dbdee1 !important;
    font-family: var(--font-primary) !important;
}

.dm-header {
    background-color: #1e1f22 !important;
    padding: 10px 12px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 8px !important;
    cursor: grab !important;
    user-select: none !important;
    font-weight: 600 !important;
    font-size: 13px !important;
}

.dm-header:active {
    cursor: grabbing !important;
}

.dm-channel-select {
    background-color: #2b2d31 !important;
    color: #f2f3f5 !important;
    border: 1px solid #3f4147 !important;
    border-radius: 5px !important;
    padding: 4px 6px !important;
    font-size: 12px !important;
    max-width: 195px !important;
    outline: none !important;
}

.dm-messages {
    flex: 1 !important;
    padding: 10px !important;
    overflow-y: auto !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
}

.dm-msg {
    background-color: #313338 !important;
    padding: 6px 10px !important;
    border-radius: 6px !important;
    font-size: 13px !important;
    line-height: 1.35 !important;
    word-break: break-word !important;
}

.dm-msg-self {
    background-color: #383a40 !important;
    border-left: 3px solid #5865f2 !important;
}

.dm-msg-meta {
    font-size: 11px !important;
    color: #949ba4 !important;
    margin-bottom: 2px !important;
    display: flex !important;
    justify-content: space-between !important;
}

.dm-form {
    display: flex !important;
    padding: 8px !important;
    background-color: #1e1f22 !important;
    gap: 6px !important;
}

.dm-form input {
    flex: 1 !important;
    background-color: #383a40 !important;
    border: none !important;
    border-radius: 5px !important;
    padding: 8px 10px !important;
    color: #f2f3f5 !important;
    font-size: 13px !important;
    outline: none !important;
}

.dm-form button {
    background-color: #5865f2 !important;
    color: white !important;
    border: none !important;
    border-radius: 5px !important;
    padding: 0 12px !important;
    font-weight: 600 !important;
    font-size: 12px !important;
    cursor: pointer !important;
}

.dm-form button:hover {
    background-color: #4752c4 !important;
}
`;

const settings = definePluginSettings({
    defaultOpen: {
        type: OptionType.BOOLEAN,
        description: "Open the floating DM dock automatically on startup",
        default: false,
    },
});

interface SimpleMessage {
    id: string;
    content: string;
    authorId: string;
    authorName: string;
    timestamp: string;
}

function FloatingDmDock() {
    const { defaultOpen } = settings.use(["defaultOpen"]);
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const [dmChannels, setDmChannels] = useState<any[]>([]);
    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
    const [messages, setMessages] = useState<SimpleMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [unreadMap, setUnreadMap] = useState<Record<string, boolean>>({});

    const [position, setPosition] = useState({ x: 76, y: 40 });
    const isDragging = useRef(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setIsOpen(defaultOpen);
    }, [defaultOpen]);

    const getChannelLabel = (channel: any) => {
        if (!channel) return "Unknown DM";
        if (channel.name) return channel.name;
        const currentUserId = UserStore?.getCurrentUser?.()?.id;
        const recipientIds: string[] = channel.recipients || [];
        const names = recipientIds
            .filter(id => id !== currentUserId)
            .map(id => {
                const u = UserStore?.getUser?.(id);
                return u ? (u.globalName || u.username) : "User";
            });
        return names.join(", ") || "Direct Message";
    };

    const refreshChannels = () => {
        try {
            const ids: string[] = PrivateChannelSortStore?.getPrivateChannelIds?.() || [];
            const channels = ids
                .map(id => ChannelStore?.getChannel?.(id))
                .filter(c => c && (c.type === 1 || c.type === 3));
            setDmChannels(channels);
            if (!selectedChannelId && channels.length > 0) {
                setSelectedChannelId(channels[0].id);
            }
        } catch (e) {
            console.error("[FloatingDmDock] refreshChannels error:", e);
        }
    };

    const loadMessages = async (channelId: string) => {
        try {
            const cached = MessageStore?.getMessages?.(channelId);
            if (!cached || cached.length === 0) {
                await MessageActions?.fetchMessages?.({ channelId, limit: 25 });
            }
            syncMessagesFromStore(channelId);
        } catch (e) {
            console.error("[FloatingDmDock] loadMessages error:", e);
        }
    };

    const syncMessagesFromStore = (channelId: string) => {
        try {
            const msgCollection = MessageStore?.getMessages?.(channelId);
            if (!msgCollection) return;
            const arr = msgCollection.toArray().slice(-30).map((m: any) => ({
                id: m.id,
                content: m.content || (m.attachments?.length ? "[Attachment]" : "[Embed]"),
                authorId: m.author?.id || "",
                authorName: m.author?.globalName || m.author?.username || "User",
                timestamp: new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            }));
            setMessages(arr);
        } catch (e) {
            console.error("[FloatingDmDock] syncMessagesFromStore error:", e);
        }
    };

    useEffect(() => {
        refreshChannels();

        const onMessageCreate = (event: any) => {
            const msg = event.message;
            if (!msg) return;
            const channel = ChannelStore?.getChannel?.(msg.channel_id);
            if (!channel || (channel.type !== 1 && channel.type !== 3)) return;

            refreshChannels();

            if (msg.channel_id === selectedChannelId) {
                syncMessagesFromStore(msg.channel_id);
            } else {
                setUnreadMap(prev => ({ ...prev, [msg.channel_id]: true }));
            }
        };

        FluxDispatcher?.subscribe?.("MESSAGE_CREATE", onMessageCreate);
        return () => {
            FluxDispatcher?.unsubscribe?.("MESSAGE_CREATE", onMessageCreate);
        };
    }, [selectedChannelId]);

    useEffect(() => {
        if (selectedChannelId && isOpen) {
            loadMessages(selectedChannelId);
            setUnreadMap(prev => ({ ...prev, [selectedChannelId]: false }));
        }
    }, [selectedChannelId, isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || !selectedChannelId) return;

        const text = inputValue.trim();
        setInputValue("");

        try {
            await RestAPI.post({
                url: `/channels/${selectedChannelId}/messages`,
                body: {
                    content: text,
                    nonce: Date.now().toString(),
                },
            });
        } catch (err) {
            console.error("[FloatingDmDock] Failed to send DM:", err);
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        isDragging.current = true;
        dragOffset.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging.current) return;
            setPosition({
                x: Math.max(10, Math.min(window.innerWidth - 350, e.clientX - dragOffset.current.x)),
                y: Math.max(10, Math.min(window.innerHeight - 100, e.clientY - dragOffset.current.y)),
            });
        };

        const handleMouseUp = () => {
            isDragging.current = false;
        };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, []);

    const currentUserId = UserStore?.getCurrentUser?.()?.id;
    const hasUnread = Object.values(unreadMap).some(Boolean);

    return (
        <>
            <style>{STYLES}</style>
            <button
                className="dm-toggle-btn"
                onClick={() => setIsOpen(prev => !prev)}
            >
                {isOpen ? "Close DMs" : `DMs${hasUnread ? " •" : ""}`}
            </button>

            {isOpen && (
                <div
                    className="dm-dock"
                    style={{ left: `${position.x}px`, top: `${position.y}px` }}
                >
                    <div className="dm-header" onMouseDown={handleMouseDown}>
                        <select
                            className="dm-channel-select"
                            value={selectedChannelId || ""}
                            onChange={e => setSelectedChannelId(e.target.value)}
                            onMouseDown={e => e.stopPropagation()}
                        >
                            {dmChannels.map(ch => (
                                <option key={ch.id} value={ch.id}>
                                    {unreadMap[ch.id] ? "● " : ""}
                                    {getChannelLabel(ch)}
                                </option>
                            ))}
                        </select>
                        <button
                            onClick={() => setIsOpen(false)}
                            style={{
                                background: "none",
                                border: "none",
                                color: "#b5bac1",
                                cursor: "pointer",
                                fontSize: "16px",
                            }}
                        >
                            ✕
                        </button>
                    </div>

                    <div className="dm-messages">
                        {messages.map(m => (
                            <div
                                key={m.id}
                                className={`dm-msg ${m.authorId === currentUserId ? "dm-msg-self" : ""}`}
                            >
                                <div className="dm-msg-meta">
                                    <span>{m.authorName}</span>
                                    <span>{m.timestamp}</span>
                                </div>
                                <div>{m.content}</div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="dm-form" onSubmit={handleSend}>
                        <input
                            type="text"
                            placeholder="Message..."
                            value={inputValue}
                            onChange={e => setInputValue(e.target.value)}
                        />
                        <button type="submit">Send</button>
                    </form>
                </div>
            )}
        </>
    );
}

let container: HTMLDivElement | null = null;
let root: any = null;

export default definePlugin({
    name: "FloatingDmDock",
    description: "Adds a floating, draggable DM window so you can read and reply to DMs anywhere in Discord.",
    authors: [{ name: "Pharphy", id: 1269662489658785895n }],
    settings,

    start() {
        console.log("[FloatingDmDock] Starting plugin...");
        document.getElementById("vc-floating-dm-dock")?.remove();

        container = document.createElement("div");
        container.id = "vc-floating-dm-dock";
        const target = document.getElementById("app-mount") || document.body;
        target.appendChild(container);

        const anyCommon = WebpackCommon as any;
        const createRootFn =
            anyCommon.createRoot ||
            anyCommon.ReactDOMClient?.createRoot ||
            anyCommon.ReactDOM?.createRoot ||
            ReactDOMClientLazy?.createRoot;

        if (typeof createRootFn === "function") {
            root = createRootFn(container);
            root.render(<FloatingDmDock />);
            console.log("[FloatingDmDock] Mounted via createRoot");
        } else if (typeof anyCommon.ReactDOM?.render === "function") {
            anyCommon.ReactDOM.render(<FloatingDmDock />, container);
            console.log("[FloatingDmDock] Mounted via ReactDOM.render");
        } else {
            throw new Error("Could not locate React createRoot or render in Discord");
        }
    },

    stop() {
        const anyCommon = WebpackCommon as any;
        if (root) {
            root.unmount();
            root = null;
        } else if (container && typeof anyCommon.ReactDOM?.unmountComponentAtNode === "function") {
            anyCommon.ReactDOM.unmountComponentAtNode(container);
        }
        container?.remove();
        container = null;
    },
});
