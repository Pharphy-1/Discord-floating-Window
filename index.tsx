/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import {
    ChannelStore,
    FluxDispatcher,
    MessageActions,
    MessageStore,
    React,
    RestAPI,
    UserStore,
} from "@webpack/common";
import * as WebpackCommon from "@webpack/common";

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
    width: 360px;
    height: 460px;
    min-width: 280px !important;
    min-height: 300px !important;
    max-width: 90vw !important;
    max-height: 90vh !important;
    resize: both !important;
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
    padding: 8px 12px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 8px !important;
    cursor: grab !important;
    user-select: none !important;
    font-weight: 600 !important;
    font-size: 13px !important;
    flex-shrink: 0 !important;
}

.dm-header:active {
    cursor: grabbing !important;
}

.dm-header-left {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    flex: 1 !important;
    min-width: 0 !important;
}

.dm-header-avatar {
    width: 24px !important;
    height: 24px !important;
    border-radius: 50% !important;
    object-fit: cover !important;
    flex-shrink: 0 !important;
    background-color: #313338 !important;
}

.dm-channel-select {
    background-color: #2b2d31 !important;
    color: #f2f3f5 !important;
    border: 1px solid #3f4147 !important;
    border-radius: 5px !important;
    padding: 4px 6px !important;
    font-size: 12px !important;
    width: 100% !important;
    min-width: 0 !important;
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
    padding: 8px 10px !important;
    border-radius: 6px !important;
    font-size: 13px !important;
    line-height: 1.35 !important;
    word-break: break-word !important;
    display: flex !important;
    align-items: flex-start !important;
    gap: 8px !important;
}

.dm-msg-self {
    background-color: #383a40 !important;
    border-left: 3px solid #5865f2 !important;
}

.dm-msg-avatar {
    width: 28px !important;
    height: 28px !important;
    border-radius: 50% !important;
    object-fit: cover !important;
    flex-shrink: 0 !important;
    margin-top: 2px !important;
    background-color: #1e1f22 !important;
}

.dm-msg-body {
    flex: 1 !important;
    min-width: 0 !important;
}

.dm-msg-meta {
    font-size: 11px !important;
    color: #949ba4 !important;
    margin-bottom: 3px !important;
    display: flex !important;
    justify-content: space-between !important;
    gap: 6px !important;
}

.dm-msg-author {
    font-weight: 600 !important;
    color: #f2f3f5 !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
}

.dm-embed {
    margin-top: 6px !important;
    background-color: #2b2d31 !important;
    border-left: 3px solid #5865f2 !important;
    border-radius: 4px !important;
    padding: 6px 8px !important;
    font-size: 12px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 4px !important;
}

.dm-embed-author {
    font-size: 11px !important;
    font-weight: 600 !important;
    color: #b5bac1 !important;
}

.dm-embed-title {
    font-weight: 600 !important;
    color: #00a8fc !important;
    text-decoration: none !important;
}

.dm-embed-title-text {
    font-weight: 600 !important;
    color: #f2f3f5 !important;
}

.dm-embed-desc {
    color: #dbdee1 !important;
    white-space: pre-wrap !important;
    line-height: 1.3 !important;
}

.dm-embed-fields {
    display: flex !important;
    flex-direction: column !important;
    gap: 4px !important;
    margin-top: 2px !important;
}

.dm-embed-field-name {
    font-weight: 600 !important;
    color: #f2f3f5 !important;
    font-size: 11px !important;
}

.dm-embed-field-val {
    color: #dbdee1 !important;
    font-size: 11px !important;
    white-space: pre-wrap !important;
}

.dm-media-img {
    margin-top: 6px !important;
    max-width: 100% !important;
    max-height: 180px !important;
    border-radius: 4px !important;
    object-fit: contain !important;
    display: block !important;
}

.dm-attachment-link {
    display: inline-block !important;
    margin-top: 4px !important;
    color: #00a8fc !important;
    font-size: 12px !important;
    text-decoration: underline !important;
}

.dm-form {
    display: flex !important;
    padding: 8px 14px 8px 8px !important;
    background-color: #1e1f22 !important;
    gap: 6px !important;
    flex-shrink: 0 !important;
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
    min-width: 0 !important;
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

interface SimpleEmbed {
    title?: string;
    url?: string;
    description?: string;
    color?: string;
    authorName?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    fields?: { name: string; value: string }[];
}

interface SimpleAttachment {
    id: string;
    filename: string;
    url: string;
    isImage: boolean;
}

interface SimpleMessage {
    id: string;
    content: string;
    authorId: string;
    authorName: string;
    authorAvatar: string;
    timestamp: string;
    embeds: SimpleEmbed[];
    attachments: SimpleAttachment[];
}

function getUserAvatarUrl(user: any): string {
    if (!user) return "https://discordapp.com";
    if (typeof user.getAvatarURL === "function") {
        return user.getAvatarURL(undefined, 64, true);
    }
    if (user.avatar) {
        const ext = user.avatar.startsWith("a_") ? "gif" : "webp";
        return `https://discordapp.com{user.id}/${user.avatar}.${ext}?size=64`;
    }
    const index = user.discriminator && user.discriminator !== "0"
        ? Number(user.discriminator) % 5
        : Number((BigInt(user.id || 0) >> 22n) % 6n);
    return `https://discordapp.com{index}.png`;
}

function getChannelAvatarUrl(channel: any): string {
    if (!channel) return "https://discordapp.com";
    if (channel.icon) {
        return `https://discordapp.com{channel.id}/${channel.icon}.webp?size=64`;
    }
    const currentUserId = UserStore?.getCurrentUser?.()?.id;
    const otherId = (channel.recipients || []).find((id: string) => id !== currentUserId);
    if (otherId) {
        const u = UserStore?.getUser?.(otherId);
        return getUserAvatarUrl(u);
    }
    return "https://discordapp.com";
}

function FloatingDmDock() {
    const [isOpen, setIsOpen] = React.useState<boolean>(() => Boolean(settings.store.defaultOpen));
    const [dmChannels, setDmChannels] = React.useState<any[]>([]);
    const [selectedChannelId, setSelectedChannelId] = React.useState<string | null>(null);
    const [messages, setMessages] = React.useState<SimpleMessage[]>([]);
    const [inputValue, setInputValue] = React.useState("");
    const [unreadMap, setUnreadMap] = React.useState<Record<string, boolean>>({});

    const [position, setPosition] = React.useState({ x: 76, y: 40 });
    const isDragging = React.useRef(false);
    const dragOffset = React.useRef({ x: 0, y: 0 });
    const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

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
            const arr: SimpleMessage[] = msgCollection.toArray().slice(-30).map((m: any) => {
                const storeUser = UserStore?.getUser?.(m.author?.id) || m.author;
                const embeds: SimpleEmbed[] = (m.embeds || []).map((e: any) => {
                    let hexColor = "#5865f2";
                    if (typeof e.color === "number") {
                        hexColor = `#${e.color.toString(16).padStart(6, "0")}`;
                    } else if (typeof e.color === "string" && e.color.startsWith("#")) {
                        hexColor = e.color;
                    }
                    return {
                        title: e.rawTitle || e.title,
                        url: e.url,
                        description: e.rawDescription || e.description,
                        color: hexColor,
                        authorName: e.author?.name,
                        imageUrl: e.image?.proxyURL || e.image?.url,
                        thumbnailUrl: e.thumbnail?.proxyURL || e.thumbnail?.url,
                        fields: (e.fields || []).map((f: any) => ({
                            name: f.rawName || f.name || "",
                            value: f.rawValue || f.value || "",
                        })),
                    };
                });

                const attachments: SimpleAttachment[] = (m.attachments || []).map((a: any) => {
                    const url = a.proxy_url || a.proxyURL || a.url || "";
                    const filename = a.filename || "attachment";
                    const isImage = Boolean(
                        a.content_type?.startsWith("image/") ||
                        /\.(png|jpe?g|gif|webp)(\?|$)/i.test(filename) ||
                        /\.(png|jpe?g|gif|webp)(\?|$)/i.test(url)
                    );
                    return {
                        id: a.id || url,
                        filename,
                        url,
                        isImage,
                    };
                });

                return {
                    id: m.id,
                    content: m.content || "",
                    authorId: m.author?.id || "",
                    authorName: storeUser?.globalName || storeUser?.username || "User",
                    authorAvatar: getUserAvatarUrl(storeUser),
                    timestamp: new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    embeds,
                    attachments,
                };
            });
            setMessages(arr);
        } catch (e) {
            console.error("[FloatingDmDock] syncMessagesFromStore error:", e);
        }
    };

    React.useEffect(() => {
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

    React.useEffect(() => {
        if (selectedChannelId && isOpen) {
            loadMessages(selectedChannelId);
            setUnreadMap(prev => ({ ...prev, [selectedChannelId]: false }));
        }
    }, [selectedChannelId, isOpen]);

    React.useEffect(() => {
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

    React.useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging.current) return;
            setPosition({
                x: Math.max(10, Math.min(window.innerWidth - 300, e.clientX - dragOffset.current.x)),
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
    const activeChannel = dmChannels.find(c => c.id === selectedChannelId);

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
                        <div className="dm-header-left">
                            <img
                                className="dm-header-avatar"
                                src={getChannelAvatarUrl(activeChannel)}
                                alt=""
                            />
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
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            style={{
                                background: "none",
                                border: "none",
                                color: "#b5bac1",
                                cursor: "pointer",
                                fontSize: "16px",
                                flexShrink: 0,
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
                                <img
                                    className="dm-msg-avatar"
                                    src={m.authorAvatar}
                                    alt={m.authorName}
                                />
                                <div className="dm-msg-body">
                                    <div className="dm-msg-meta">
                                        <span className="dm-msg-author">{m.authorName}</span>
                                        <span>{m.timestamp}</span>
                                    </div>

                                    {m.content && <div>{m.content}</div>}

                                    {m.attachments.map(att =>
                                        att.isImage ? (
                                            <a key={att.id} href={att.url} target="_blank" rel="noreferrer">
                                                <img className="dm-media-img" src={att.url} alt={att.filename} />
                                            </a>
                                        ) : (
                                            <a
                                                key={att.id}
                                                className="dm-attachment-link"
                                                href={att.url}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                📎 {att.filename}
                                            </a>
                                        )
                                    )}

                                    {m.embeds.map((emb, idx) => (
                                        <div
                                            key={idx}
                                            className="dm-embed"
                                            style={{ borderLeftColor: emb.color || "#5865f2" }}
                                        >
                                            {emb.authorName && (
                                                <div className="dm-embed-author">{emb.authorName}</div>
                                            )}
                                            {emb.title && (
                                                emb.url ? (
                                                    <a
                                                        className="dm-embed-title"
                                                        href={emb.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        {emb.title}
                                                    </a>
                                                ) : (
                                                    <div className="dm-embed-title-text">{emb.title}</div>
                                                )
                                            )}
                                            {emb.description && (
                                                <div className="dm-embed-desc">{emb.description}</div>
                                            )}
                                            {emb.fields && emb.fields.length > 0 && (
                                                <div className="dm-embed-fields">
                                                    {emb.fields.map((f, fIdx) => (
                                                        <div key={fIdx}>
                                                            <div className="dm-embed-field-name">{f.name}</div>
                                                            <div className="dm-embed-field-val">{f.value}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {(emb.imageUrl || emb.thumbnailUrl) && (
                                                <img
                                                    className="dm-media-img"
                                                    src={emb.imageUrl || emb.thumbnailUrl}
                                                    alt=""
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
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
