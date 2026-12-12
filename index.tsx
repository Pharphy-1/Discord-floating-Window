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
    position: fixed;
    top: 4px;
    right: 225px;
    z-index: 99999;
    -webkit-app-region: no-drag;
    background-color: #5865f2;
    color: #ffffff;
    border: none;
    border-radius: 6px;
    padding: 3px 10px;
    font-weight: 600;
    font-size: 12px;
    line-height: 16px;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
    transition: background-color 0.15s ease;
}

.dm-toggle-btn:hover {
    background-color: #4752c4;
}

.dm-dock {
    position: fixed;
    width: 340px;
    height: 430px;
    background-color: #2b2d31;
    border: 1px solid #1e1f22;
    border-radius: 10px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    z-index: 99999;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #dbdee1;
    font-family: var(--font-primary);
}

.dm-header {
    background-color: #1e1f22;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: grab;
    user-select: none;
    font-weight: 600;
    font-size: 13px;
}

.dm-header:active {
    cursor: grabbing;
}

.dm-channel-select {
    background-color: #2b2d31;
    color: #f2f3f5;
    border: 1px solid #3f4147;
    border-radius: 5px;
    padding: 4px 6px;
    font-size: 12px;
    max-width: 195px;
    outline: none;
}

.dm-messages {
    flex: 1;
    padding: 10px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.dm-msg {
    background-color: #313338;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 13px;
    line-height: 1.35;
    word-break: break-word;
}

.dm-msg-self {
    background-color: #383a40;
    border-left: 3px solid #5865f2;
}

.dm-msg-meta {
    font-size: 11px;
    color: #949ba4;
    margin-bottom: 2px;
    display: flex;
    justify-content: space-between;
}

.dm-form {
    display: flex;
    padding: 8px;
    background-color: #1e1f22;
    gap: 6px;
}

.dm-form input {
    flex: 1;
    background-color: #383a40;
    border: none;
    border-radius: 5px;
    padding: 8px 10px;
    color: #f2f3f5;
    font-size: 13px;
    outline: none;
}

.dm-form button {
    background-color: #5865f2;
    color: white;
    border: none;
    border-radius: 5px;
    padding: 0 12px;
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
}

.dm-form button:hover {
    background-color: #4752c4;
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
    const [isOpen, setIsOpen] = useState(settings.store.defaultOpen);
    const [dmChannels, setDmChannels] = useState<any[]>([]);
    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
    const [messages, setMessages] = useState<SimpleMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [unreadMap, setUnreadMap] = useState<Record<string, boolean>>({});

    const [position, setPosition] = useState({ x: window.innerWidth - 360, y: 40 });
    const isDragging = useRef(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    const getChannelLabel = (channel: any) => {
        if (!channel) return "Unknown DM";
        if (channel.name) return channel.name;
        const currentUserId = UserStore.getCurrentUser()?.id;
        const recipientIds: string[] = channel.recipients || [];
        const names = recipientIds
            .filter(id => id !== currentUserId)
            .map(id => {
                const u = UserStore.getUser(id);
                return u ? (u.globalName || u.username) : "User";
            });
        return names.join(", ") || "Direct Message";
    };

    const refreshChannels = () => {
        const ids: string[] = PrivateChannelSortStore?.getPrivateChannelIds?.() || [];
        const channels = ids
            .map(id => ChannelStore.getChannel(id))
            .filter(c => c && (c.type === 1 || c.type === 3));
        setDmChannels(channels);
        if (!selectedChannelId && channels.length > 0) {
            setSelectedChannelId(channels[0].id);
        }
    };

    const loadMessages = async (channelId: string) => {
        const cached = MessageStore.getMessages(channelId);
        if (!cached || cached.length === 0) {
            await MessageActions.fetchMessages({ channelId, limit: 25 });
        }
        syncMessagesFromStore(channelId);
    };

    const syncMessagesFromStore = (channelId: string) => {
        const msgCollection = MessageStore.getMessages(channelId);
        if (!msgCollection) return;
        const arr = msgCollection.toArray().slice(-30).map((m: any) => ({
            id: m.id,
            content: m.content || (m.attachments?.length ? "[Attachment]" : "[Embed]"),
            authorId: m.author.id,
            authorName: m.author.globalName || m.author.username,
            timestamp: new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        }));
        setMessages(arr);
    };

    useEffect(() => {
        refreshChannels();

        const onMessageCreate = (event: any) => {
            const msg = event.message;
            if (!msg) return;
            const channel = ChannelStore.getChannel(msg.channel_id);
            if (!channel || (channel.type !== 1 && channel.type !== 3)) return;

            refreshChannels();

            if (msg.channel_id === selectedChannelId) {
                syncMessagesFromStore(msg.channel_id);
            } else {
                setUnreadMap(prev => ({ ...prev, [msg.channel_id]: true }));
            }
        };

        FluxDispatcher.subscribe("MESSAGE_CREATE", onMessageCreate);
        return () => {
            FluxDispatcher.unsubscribe("MESSAGE_CREATE", onMessageCreate);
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

    const currentUserId = UserStore.getCurrentUser()?.id;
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
        container = document.createElement("div");
        container.id = "vc-floating-dm-dock";
        document.body.appendChild(container);

        const anyCommon = WebpackCommon as any;
        const createRootFn =
            anyCommon.createRoot ||
            anyCommon.ReactDOMClient?.createRoot ||
            anyCommon.ReactDOM?.createRoot ||
            ReactDOMClientLazy?.createRoot;

        if (typeof createRootFn === "function") {
            root = createRootFn(container);
            root.render(<FloatingDmDock />);
        } else if (typeof anyCommon.ReactDOM?.render === "function") {
            anyCommon.ReactDOM.render(<FloatingDmDock />, container);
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
