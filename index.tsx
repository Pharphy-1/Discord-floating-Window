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
    ReadStateStore,
    RestAPI,
    UserStore,
} from "@webpack/common";
import * as WebpackCommon from "@webpack/common";

const PrivateChannelSortStore = findByPropsLazy("getPrivateChannelIds");
const ReactDOMClientLazy = findByPropsLazy("createRoot", "hydrateRoot");

const PURE_MEDIA_URL_REGEX = new RegExp(
    "^https?:\(//\S+\\.\)(?:gifv?|mp4|webm|mov|png|jpe?g|webp)(?:\\?\(\S*\))?\(\vert{}^https?://(?:tenor\\.com\vert{}media\\.tenor\\.com\vert{}giphy\\.com\vert{}media\\.giphy\\.com\vert{}i\\.giphy\\.com\vert{}cdn\\.discordapp\\.com\vert{}media\\.discordapp\\.net)/\S+\)",
    "i"
);

const VIDEO_EXT_REGEX = new RegExp("\\.(mp4|webm|mov|m4v)(\\?|\$)", "i");
const IMAGE_EXT_REGEX = new RegExp("\\.(png|jpe?g|gif|webp)(\\?|\$)", "i");
const HEX_6_REGEX = new RegExp("^[0-9a-fA-F]{6}\$");
const HEX_3_REGEX = new RegExp("^[0-9a-fA-F]{3}\$");
const MENTION_SPLIT_REGEX = new RegExp("(<@!?\\d+>)", "g");
const MENTION_MATCH_REGEX = new RegExp("^<@!?(\\d+)>\$");

const STYLES = `
.dm-toggle-btn {
    position: fixed !important;
    top: 6px !important;
    left: 76px !important;
    z-index: 2147483646 !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    visibility: visible !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    -webkit-app-region: no-drag !important;
    background-color: var(--brand-500, #5865f2) !important;
    background: var(--brand-500, #5865f2) !important;
    color: var(--white, #ffffff) !important;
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
    background-color: var(--brand-560, #4752c4) !important;
    background: var(--brand-560, #4752c4) !important;
}

.dm-toggle-dot {
    width: 8px !important;
    height: 8px !important;
    border-radius: 50% !important;
    background-color: var(--status-danger, #f23f43) !important;
    box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.85) !important;
    flex-shrink: 0 !important;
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
    background-color: var(--background-primary, #313338) !important;
    border: 1px solid var(--background-modifier-accent, #1e1f22) !important;
    border-radius: 10px !important;
    box-shadow: var(--elevation-high, 0 8px 24px rgba(0, 0, 0, 0.5)) !important;
    z-index: 2147483646 !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    color: var(--text-normal, #dbdee1) !important;
    font-family: var(--font-primary) !important;
    backdrop-filter: blur(12px) !important;
    --dm-bubble-alpha: 0.8;
    --dm-ping-hex: #f0b232;
    --dm-ping-rgb: 240, 178, 50;
}

.dm-dock-has-bg {
    background-color: #141518 !important;
}

.dm-dock-has-bg .dm-header {
    background-color: rgba(20, 21, 24, 0.72) !important;
    backdrop-filter: blur(8px) !important;
}

.dm-dock-has-bg .dm-form {
    background-color: rgba(20, 21, 24, 0.78) !important;
    backdrop-filter: blur(8px) !important;
}

.dm-dock-has-bg .dm-form input {
    background-color: rgba(49, 51, 56, 0.8) !important;
}

.dm-header {
    position: relative !important;
    background-color: var(--background-tertiary, #1e1f22) !important;
    border-bottom: 1px solid var(--background-modifier-accent, rgba(255, 255, 255, 0.06)) !important;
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
    z-index: 20 !important;
}

.dm-header:active {
    cursor: grabbing !important;
}

.dm-picker-wrapper {
    position: relative !important;
    flex: 1 !important;
    min-width: 0 !important;
}

.dm-picker-trigger {
    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 8px !important;
    background-color: var(--background-secondary, #2b2d31) !important;
    color: var(--header-primary, #f2f3f5) !important;
    border: 1px solid var(--background-modifier-accent, rgba(255, 255, 255, 0.08)) !important;
    border-radius: 6px !important;
    padding: 4px 8px !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    cursor: pointer !important;
    transition: background-color 0.12s ease, border-color 0.12s ease !important;
}

.dm-picker-trigger:hover {
    background-color: var(--background-modifier-hover, rgba(255, 255, 255, 0.06)) !important;
    border-color: var(--brand-500, #5865f2) !important;
}

.dm-picker-trigger-has-unread {
    border-color: rgba(242, 63, 67, 0.55) !important;
}

.dm-picker-trigger-left {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    min-width: 0 !important;
    flex: 1 !important;
}

.dm-picker-trigger-right {
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    flex-shrink: 0 !important;
}

.dm-picker-avatar {
    width: 22px !important;
    height: 22px !important;
    border-radius: 50% !important;
    object-fit: cover !important;
    flex-shrink: 0 !important;
    background-color: var(--background-tertiary, #1e1f22) !important;
}

.dm-picker-label {
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
    text-align: left !important;
}

.dm-picker-caret {
    font-size: 10px !important;
    color: var(--text-muted, #949ba4) !important;
    flex-shrink: 0 !important;
}

.dm-picker-menu {
    position: absolute !important;
    top: calc(100% + 6px) !important;
    left: 0 !important;
    right: 0 !important;
    max-height: 250px !important;
    overflow-y: auto !important;
    background-color: var(--background-floating, #18191c) !important;
    border: 1px solid var(--background-modifier-accent, rgba(255, 255, 255, 0.1)) !important;
    border-radius: 8px !important;
    box-shadow: var(--elevation-high, 0 8px 20px rgba(0, 0, 0, 0.6)) !important;
    padding: 4px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 2px !important;
    z-index: 100 !important;
}

.dm-picker-item {
    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 8px !important;
    background: transparent !important;
    border: none !important;
    border-radius: 5px !important;
    padding: 6px 8px !important;
    color: var(--text-normal, #dbdee1) !important;
    font-size: 12px !important;
    font-weight: 500 !important;
    cursor: pointer !important;
    text-align: left !important;
    transition: background-color 0.1s ease !important;
}

.dm-picker-item:hover {
    background-color: var(--background-modifier-hover, rgba(255, 255, 255, 0.06)) !important;
    color: var(--header-primary, #ffffff) !important;
}

.dm-picker-item-active {
    background-color: var(--background-modifier-selected, rgba(88, 101, 242, 0.2)) !important;
    color: var(--header-primary, #ffffff) !important;
    font-weight: 600 !important;
}

.dm-picker-item-unread {
    color: var(--header-primary, #ffffff) !important;
    font-weight: 700 !important;
}

.dm-picker-item-left {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    min-width: 0 !important;
    flex: 1 !important;
}

.dm-unread-dot {
    width: 8px !important;
    height: 8px !important;
    border-radius: 50% !important;
    background-color: var(--status-danger, #f23f43) !important;
    box-shadow: 0 0 6px rgba(242, 63, 67, 0.65) !important;
    flex-shrink: 0 !important;
}

.dm-messages {
    flex: 1 !important;
    padding: 10px !important;
    overflow-y: auto !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
}

.dm-empty-state {
    margin: auto !important;
    text-align: center !important;
    color: var(--text-muted, #949ba4) !important;
    font-size: 12px !important;
    padding: 16px !important;
}

.dm-msg {
    position: relative !important;
    background-color: rgba(30, 31, 34, var(--dm-bubble-alpha, 0.8)) !important;
    backdrop-filter: blur(6px) !important;
    padding: 8px 10px !important;
    border-radius: 8px !important;
    font-size: 13px !important;
    line-height: 1.35 !important;
    word-break: break-word !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 4px !important;
    transition: background-color 0.12s ease !important;
}

.dm-msg:hover {
    background-color: rgba(43, 45, 49, calc(var(--dm-bubble-alpha, 0.8) + 0.08)) !important;
}

.dm-msg-self {
    background-color: rgba(38, 40, 46, var(--dm-bubble-alpha, 0.8)) !important;
    border-left: 3px solid var(--brand-500, #5865f2) !important;
}

.dm-msg-mentioned {
    background-color: rgba(var(--dm-ping-rgb, 240, 178, 50), 0.16) !important;
    border-left: 3px solid var(--dm-ping-hex, #f0b232) !important;
}

.dm-msg-mentioned:hover {
    background-color: rgba(var(--dm-ping-rgb, 240, 178, 50), 0.24) !important;
}

.dm-mention {
    display: inline-block !important;
    background-color: rgba(88, 101, 242, 0.3) !important;
    color: #c9cdfb !important;
    border-radius: 4px !important;
    padding: 0 4px !important;
    font-weight: 600 !important;
    line-height: 1.3 !important;
    transition: background-color 0.12s ease, color 0.12s ease !important;
}

.dm-mention:hover {
    background-color: var(--brand-500, #5865f2) !important;
    color: #ffffff !important;
}

.dm-mention-self {
    background-color: rgba(var(--dm-ping-rgb, 240, 178, 50), 0.26) !important;
    color: var(--dm-ping-hex, #f0b232) !important;
}

.dm-mention-self:hover {
    background-color: var(--dm-ping-hex, #f0b232) !important;
    color: #ffffff !important;
}

.dm-msg-reply-ref {
    display: flex !important;
    align-items: center !important;
    gap: 4px !important;
    font-size: 11px !important;
    color: var(--text-muted, #949ba4) !important;
    padding-left: 4px !important;
    border-left: 2px solid var(--interactive-muted, #4e5058) !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
}

.dm-msg-row {
    display: flex !important;
    align-items: flex-start !important;
    gap: 8px !important;
}

.dm-msg-avatar {
    width: 28px !important;
    height: 28px !important;
    border-radius: 50% !important;
    object-fit: cover !important;
    flex-shrink: 0 !important;
    margin-top: 2px !important;
    background-color: var(--background-tertiary, #1e1f22) !important;
}

.dm-msg-body {
    flex: 1 !important;
    min-width: 0 !important;
}

.dm-msg-meta {
    font-size: 11px !important;
    color: var(--text-muted, #949ba4) !important;
    margin-bottom: 3px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 6px !important;
}

.dm-msg-meta-right {
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    flex-shrink: 0 !important;
}

.dm-msg-author {
    font-weight: 600 !important;
    color: var(--header-primary, #f2f3f5) !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
}

.dm-reply-action-btn {
    opacity: 0 !important;
    background: var(--background-tertiary, #1e1f22) !important;
    color: var(--interactive-normal, #b5bac1) !important;
    border: 1px solid var(--background-modifier-accent, #3f4147) !important;
    border-radius: 4px !important;
    padding: 1px 5px !important;
    font-size: 11px !important;
    cursor: pointer !important;
    line-height: 1.2 !important;
    transition: opacity 0.12s ease, color 0.12s ease !important;
}

.dm-msg:hover .dm-reply-action-btn {
    opacity: 1 !important;
}

.dm-reply-action-btn:hover {
    color: var(--interactive-hover, #ffffff) !important;
    background: var(--brand-500, #5865f2) !important;
}

.dm-forwarded-box {
    margin-top: 4px !important;
    padding: 6px 8px !important;
    border-left: 3px solid var(--interactive-muted, #4e5058) !important;
    background-color: rgba(0, 0, 0, 0.22) !important;
    border-radius: 4px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 4px !important;
}

.dm-forwarded-header {
    display: flex !important;
    align-items: center !important;
    gap: 4px !important;
    font-size: 11px !important;
    font-weight: 600 !important;
    font-style: italic !important;
    color: var(--text-muted, #949ba4) !important;
}

.dm-embed {
    margin-top: 6px !important;
    background-color: rgba(24, 25, 28, var(--dm-bubble-alpha, 0.8)) !important;
    border-left: 3px solid var(--brand-500, #5865f2) !important;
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
    color: var(--header-secondary, #b5bac1) !important;
}

.dm-embed-title {
    font-weight: 600 !important;
    color: var(--text-link, #00a8fc) !important;
    text-decoration: none !important;
}

.dm-embed-title-text {
    font-weight: 600 !important;
    color: var(--header-primary, #f2f3f5) !important;
}

.dm-embed-desc {
    color: var(--text-normal, #dbdee1) !important;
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
    color: var(--header-primary, #f2f3f5) !important;
    font-size: 11px !important;
}

.dm-embed-field-val {
    color: var(--text-normal, #dbdee1) !important;
    font-size: 11px !important;
    white-space: pre-wrap !important;
}

.dm-media-img,
.dm-media-video {
    margin-top: 4px !important;
    max-width: 100% !important;
    max-height: 200px !important;
    border-radius: 6px !important;
    object-fit: contain !important;
    display: block !important;
    background-color: transparent !important;
}

.dm-media-img {
    cursor: zoom-in !important;
    transition: opacity 0.12s ease !important;
}

.dm-media-img:hover {
    opacity: 0.92 !important;
}

.dm-attachment-link {
    display: inline-block !important;
    margin-top: 4px !important;
    color: var(--text-link, #00a8fc) !important;
    font-size: 12px !important;
    text-decoration: underline !important;
}

.dm-reply-banner {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    background-color: var(--background-secondary, #2b2d31) !important;
    border-top: 1px solid var(--background-modifier-accent, #3f4147) !important;
    padding: 5px 10px !important;
    font-size: 11px !important;
    color: var(--text-muted, #949ba4) !important;
    flex-shrink: 0 !important;
}

.dm-reply-banner-text {
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
    flex: 1 !important;
}

.dm-reply-banner-text strong {
    color: var(--header-primary, #f2f3f5) !important;
}

.dm-reply-cancel-btn {
    background: none !important;
    border: none !important;
    color: var(--interactive-normal, #b5bac1) !important;
    cursor: pointer !important;
    font-size: 13px !important;
    padding: 0 4px !important;
    flex-shrink: 0 !important;
}

.dm-reply-cancel-btn:hover {
    color: var(--interactive-hover, #ffffff) !important;
}

.dm-form {
    display: flex !important;
    padding: 8px 14px 8px 8px !important;
    background-color: var(--background-tertiary, #1e1f22) !important;
    gap: 6px !important;
    flex-shrink: 0 !important;
}

.dm-form input {
    flex: 1 !important;
    background-color: var(--channeltextarea-background, #383a40) !important;
    border: none !important;
    border-radius: 5px !important;
    padding: 8px 10px !important;
    color: var(--text-normal, #f2f3f5) !important;
    font-size: 13px !important;
    outline: none !important;
    min-width: 0 !important;
}

.dm-form button {
    background-color: var(--brand-500, #5865f2) !important;
    color: var(--white, #ffffff) !important;
    border: none !important;
    border-radius: 5px !important;
    padding: 0 12px !important;
    font-weight: 600 !important;
    font-size: 12px !important;
    cursor: pointer !important;
}

.dm-form button:hover {
    background-color: var(--brand-560, #4752c4) !important;
}

.dm-lightbox-overlay {
    position: fixed !important;
    inset: 0 !important;
    z-index: 2147483647 !important;
    background-color: rgba(0, 0, 0, 0.85) !important;
    backdrop-filter: blur(6px) !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 24px !important;
    cursor: zoom-out !important;
    animation: dmLightboxFadeIn 0.14s ease-out !important;
}

@keyframes dmLightboxFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

.dm-lightbox-content {
    position: relative !important;
    max-width: 90vw !important;
    max-height: 85vh !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 10px !important;
    cursor: default !important;
}

.dm-lightbox-img {
    max-width: 90vw !important;
    max-height: 80vh !important;
    border-radius: 8px !important;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.75) !important;
    object-fit: contain !important;
}

.dm-lightbox-footer {
    display: flex !important;
    align-items: center !important;
    gap: 16px !important;
    font-size: 13px !important;
    font-weight: 600 !important;
}

.dm-lightbox-link {
    color: var(--text-muted, #b5bac1) !important;
    text-decoration: none !important;
    transition: color 0.12s ease !important;
}

.dm-lightbox-link:hover {
    color: var(--white, #ffffff) !important;
    text-decoration: underline !important;
}

.dm-lightbox-close-btn {
    position: fixed !important;
    top: 20px !important;
    right: 24px !important;
    background-color: rgba(30, 31, 34, 0.85) !important;
    color: #ffffff !important;
    border: 1px solid rgba(255, 255, 255, 0.15) !important;
    border-radius: 50% !important;
    width: 36px !important;
    height: 36px !important;
    font-size: 18px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    cursor: pointer !important;
    transition: background-color 0.12s ease !important;
}

.dm-lightbox-close-btn:hover {
    background-color: var(--status-danger, #f23f43) !important;
}
`;

interface SimpleEmbed {
    type?: string;
    title?: string;
    url?: string;
    description?: string;
    color?: string;
    authorName?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    videoUrl?: string;
    isGifv?: boolean;
    isPureMedia?: boolean;
    fields?: { name: string; value: string }[];
}

interface SimpleAttachment {
    id: string;
    filename: string;
    url: string;
    isImage: boolean;
    isVideo: boolean;
}

interface SimpleForwardedSnapshot {
    content: string;
    timestamp?: string;
    embeds: SimpleEmbed[];
    attachments: SimpleAttachment[];
    mentionsMap?: Record<string, string>;
}

interface SimpleReplyRef {
    authorName: string;
    content: string;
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
    mentionsMap: Record<string, string>;
    isMentionedSelf: boolean;
    forwarded?: SimpleForwardedSnapshot;
    replyRef?: SimpleReplyRef;
}

interface LightboxMedia {
    url: string;
    alt?: string;
}

function parseHexToRgb(rawHex: string | undefined): { hex: string; rgb: string } {
    const cleaned = (rawHex || "").trim().replace(/^#/, "");
    let fullHex = "f0b232";
    if (HEX_6_REGEX.test(cleaned)) {
        fullHex = cleaned;
    } else if (HEX_3_REGEX.test(cleaned)) {
        fullHex = cleaned.split("").map(c => c + c).join("");
    }
    const r = parseInt(fullHex.slice(0, 2), 16);
    const g = parseInt(fullHex.slice(2, 4), 16);
    const b = parseInt(fullHex.slice(4, 6), 16);
    return {
        hex: `#${fullHex}`,
        rgb: `${r}, ${g}, ${b}`,
    };
}

function getUserAvatarUrl(user: any): string {
    const cdnBase = ["https:", "", "discordapp.com"].join("/");
    if (!user) return `${cdnBase}/embed/avatars/0.png`;
    if (typeof user.getAvatarURL === "function") {
        return user.getAvatarURL(undefined, 64, true);
    }
    if (user.avatar) {
        const ext = user.avatar.startsWith("a_") ? "gif" : "webp";
        return `${cdnBase}/avatars/${user.id}/${user.avatar}.${ext}?size=64`;
    }
    let index = 0;
    try {
        index = user.discriminator && user.discriminator !== "0"
            ? Number(user.discriminator) % 5
            : Number((BigInt(user.id || 0) >> 22n) % 6n);
    } catch {
        index = 0;
    }
    return `${cdnBase}/embed/avatars/${index}.png`;
}

function getChannelAvatarUrl(channel: any): string {
    const cdnBase = ["https:", "", "discordapp.com"].join("/");
    if (!channel) return `${cdnBase}/embed/avatars/0.png`;
    if (channel.icon) {
        return `${cdnBase}/channel-icons/${channel.id}/${channel.icon}.webp?size=64`;
    }
    const currentUserId = UserStore?.getCurrentUser?.()?.id;
    const otherId = (channel.recipients || []).find((id: string) => id !== currentUserId);
    if (otherId) {
        const u = UserStore?.getUser?.(otherId);
        return getUserAvatarUrl(u);
    }
    return `${cdnBase}/embed/avatars/0.png`;
}

function buildMentionsMap(rawMentions: any[]): Record<string, string> {
    const map: Record<string, string> = {};
    if (!Array.isArray(rawMentions)) return map;
    for (const u of rawMentions) {
        if (!u) continue;
        const id = typeof u === "string" ? u : u.id;
        if (!id) continue;
        const storeUser = UserStore?.getUser?.(id) || (typeof u === "object" ? u : null);
        const name = storeUser?.globalName || storeUser?.global_name || storeUser?.username;
        if (name) map[id] = name;
    }
    return map;
}

function resolveUserDisplayName(userId: string, mentionsMap?: Record<string, string>): string {
    if (mentionsMap?.[userId]) return mentionsMap[userId];
    const u = UserStore?.getUser?.(userId);
    if (u) return u.globalName || u.global_name || u.username || userId;
    return userId;
}

function renderMessageContent(
    content: string,
    mentionsMap: Record<string, string> | undefined,
    currentUserId: string | undefined
): React.ReactNode {
    if (!content) return null;
    const parts = content.split(MENTION_SPLIT_REGEX);
    return parts.map((part, idx) => {
        const match = part.match(MENTION_MATCH_REGEX);
        if (match) {
            const targetId = match[1];
            const displayName = resolveUserDisplayName(targetId, mentionsMap);
            const isSelf = Boolean(currentUserId && targetId === currentUserId);
            return React.createElement(
                "span",
                {
                    key: idx,
                    className: `dm-mention ${isSelf ? "dm-mention-self" : ""}`,
                },
                `@${displayName}`
            );
        }
        return React.createElement(React.Fragment, { key: idx }, part);
    });
}

function parseEmbeds(rawEmbeds: any[]): SimpleEmbed[] {
    if (!Array.isArray(rawEmbeds)) return [];
    return rawEmbeds.map((e: any) => {
        if (!e) return {};
        let hexColor = "";
        if (typeof e.color === "number") {
            hexColor = `#${e.color.toString(16).padStart(6, "0")}`;
        } else if (typeof e.color === "string" && e.color.startsWith("#")) {
            hexColor = e.color;
        }

        const videoUrl = e.video?.proxyURL || e.video?.proxy_url || e.video?.url;
        const imageUrl = e.image?.proxyURL || e.image?.proxy_url || e.image?.url;
        const thumbnailUrl = e.thumbnail?.proxyURL || e.thumbnail?.proxy_url || e.thumbnail?.url;
        const title = e.rawTitle || e.title;
        const description = e.rawDescription || e.description;
        const authorName = e.author?.name;
        const fields = Array.isArray(e.fields)
            ? e.fields.map((f: any) => ({
                name: f?.rawName || f?.name || "",
                value: f?.rawValue || f?.value || "",
            }))
            : [];

        const isGifv = e.type === "gifv";
        const isPureMedia =
            isGifv ||
            e.type === "image" ||
            (e.type === "video" && !title && !description && !authorName && fields.length === 0);

        return {
            type: e.type,
            title,
            url: e.url,
            description,
            color: hexColor,
            authorName,
            imageUrl,
            thumbnailUrl,
            videoUrl,
            isGifv,
            isPureMedia,
            fields,
        };
    });
}

function parseAttachments(rawAttachments: any[]): SimpleAttachment[] {
    if (!Array.isArray(rawAttachments)) return [];
    return rawAttachments.map((a: any) => {
        const url = a?.proxy_url || a?.proxyURL || a?.url || "";
        const filename = a?.filename || "attachment";
        const contentType = a?.content_type || a?.contentType || "";
        const isVideo = Boolean(
            contentType.startsWith("video/") ||
            VIDEO_EXT_REGEX.test(filename) ||
            VIDEO_EXT_REGEX.test(url)
        );
        const isImage = !isVideo && Boolean(
            contentType.startsWith("image/") ||
            IMAGE_EXT_REGEX.test(filename) ||
            IMAGE_EXT_REGEX.test(url)
        );
        return {
            id: a?.id || url || Math.random().toString(),
            filename,
            url,
            isImage,
            isVideo,
        };
    });
}

function renderAttachmentsAndEmbeds(
    attachments: SimpleAttachment[],
    embeds: SimpleEmbed[],
    onOpenImage: (media: LightboxMedia) => void
) {
    return React.createElement(
        React.Fragment,
        null,
        attachments.map(att =>
            att.isVideo
                ? React.createElement("video", {
                    key: att.id,
                    className: "dm-media-video",
                    src: att.url,
                    controls: true,
                    playsInline: true,
                    preload: "metadata",
                })
                : att.isImage
                    ? React.createElement("img", {
                        key: att.id,
                        className: "dm-media-img",
                        src: att.url,
                        alt: att.filename,
                        title: "Click to enlarge",
                        onClick: () => onOpenImage({ url: att.url, alt: att.filename }),
                    })
                    : React.createElement(
                        "a",
                        {
                            key: att.id,
                            className: "dm-attachment-link",
                            href: att.url,
                            target: "_blank",
                            rel: "noreferrer",
                        },
                        `📎 ${att.filename}`
                    )
        ),
        embeds.map((emb, idx) => {
            if (emb.isPureMedia) {
                if (emb.videoUrl) {
                    return React.createElement("video", {
                        key: idx,
                        className: "dm-media-video",
                        src: emb.videoUrl,
                        poster: emb.thumbnailUrl || emb.imageUrl,
                        autoPlay: emb.isGifv,
                        loop: emb.isGifv,
                        muted: emb.isGifv,
                        controls: !emb.isGifv,
                        playsInline: true,
                    });
                }
                const mediaSrc = emb.imageUrl || emb.thumbnailUrl;
                if (mediaSrc) {
                    return React.createElement("img", {
                        key: idx,
                        className: "dm-media-img",
                        src: mediaSrc,
                        alt: emb.title || "Image",
                        title: "Click to enlarge",
                        onClick: () => onOpenImage({ url: mediaSrc, alt: emb.title }),
                    });
                }
                return null;
            }

            const embedMediaSrc = emb.imageUrl || emb.thumbnailUrl;

            return React.createElement(
                "div",
                {
                    key: idx,
                    className: "dm-embed",
                    style: emb.color ? { borderLeftColor: emb.color } : undefined,
                },
                emb.authorName &&
                    React.createElement("div", { className: "dm-embed-author" }, emb.authorName),
                emb.title &&
                    (emb.url
                        ? React.createElement(
                            "a",
                            {
                                className: "dm-embed-title",
                                href: emb.url,
                                target: "_blank",
                                rel: "noreferrer",
                            },
                            emb.title
                        )
                        : React.createElement("div", { className: "dm-embed-title-text" }, emb.title)),
                emb.description &&
                    React.createElement("div", { className: "dm-embed-desc" }, emb.description),
                emb.fields &&
                    emb.fields.length > 0 &&
                    React.createElement(
                        "div",
                        { className: "dm-embed-fields" },
                        emb.fields.map((f, fIdx) =>
                            React.createElement(
                                "div",
                                { key: fIdx },
                                React.createElement("div", { className: "dm-embed-field-name" }, f.name),
                                React.createElement("div", { className: "dm-embed-field-val" }, f.value)
                            )
                        )
                    ),
                emb.videoUrl
                    ? React.createElement("video", {
                        className: "dm-media-video",
                        src: emb.videoUrl,
                        poster: embedMediaSrc,
                        autoPlay: emb.isGifv,
                        loop: emb.isGifv,
                        muted: emb.isGifv,
                        controls: !emb.isGifv,
                        playsInline: true,
                    })
                    : embedMediaSrc &&
                        React.createElement("img", {
                            className: "dm-media-img",
                            src: embedMediaSrc,
                            alt: emb.title || "Image",
                            title: "Click to enlarge",
                            onClick: () => onOpenImage({ url: embedMediaSrc, alt: emb.title }),
                        })
            );
        })
    );
}

const settings = definePluginSettings({
    defaultOpen: {
        type: OptionType.BOOLEAN,
        description: "Open the floating DM dock automatically on startup",
        default: false,
    },
    backgroundImageUrl: {
        type: OptionType.STRING,
        description: "Direct image URL for the floating DM dock background (leave empty for default theme)",
        default: "",
    },
    backgroundDimOpacity: {
        type: OptionType.SLIDER,
        description: "Dark overlay opacity over the background picture (higher = easier to read text)",
        markers: [0, 0.2, 0.4, 0.5, 0.65, 0.8, 0.95],
        default: 0.65,
        stickToMarkers: false,
    },
    messageBubbleOpacity: {
        type: OptionType.SLIDER,
        description: "Transparency opacity of message bubbles (0 = fully see-through, 1 = solid)",
        markers: [0, 0.2, 0.4, 0.6, 0.8, 1],
        default: 0.8,
        stickToMarkers: false,
    },
    pingColorHex: {
        type: OptionType.STRING,
        description: "Hex color code for @ ping highlights (e.g. #f0b232 or #e06195)",
        default: "#f0b232",
    },
});

function FloatingDmDock() {
    const {
        backgroundImageUrl,
        backgroundDimOpacity,
        messageBubbleOpacity,
        pingColorHex,
    } = settings.use([
        "backgroundImageUrl",
        "backgroundDimOpacity",
        "messageBubbleOpacity",
        "pingColorHex",
    ]);

    const [isOpen, setIsOpen] = React.useState<boolean>(() => Boolean(settings.store.defaultOpen));
    const [dropdownOpen, setDropdownOpen] = React.useState(false);
    const [dmChannels, setDmChannels] = React.useState<any[]>([]);
    const [selectedChannelId, setSelectedChannelId] = React.useState<string | null>(null);
    const [messages, setMessages] = React.useState<SimpleMessage[]>([]);
    const [isLoadingMessages, setIsLoadingMessages] = React.useState(false);
    const [inputValue, setInputValue] = React.useState("");
    const [replyingTo, setReplyingTo] = React.useState<SimpleMessage | null>(null);
    const [unreadMap, setUnreadMap] = React.useState<Record<string, boolean>>({});
    const [lightboxMedia, setLightboxMedia] = React.useState<LightboxMedia | null>(null);

    const [position, setPosition] = React.useState({ x: 76, y: 40 });
    const isDragging = React.useRef(false);
    const dragOffset = React.useRef({ x: 0, y: 0 });
    const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const pickerRef = React.useRef<HTMLDivElement | null>(null);

    const markChannelAsRead = async (channelId: string, specificMessageId?: string) => {
        if (!channelId) return;
        setUnreadMap(prev => {
            if (!prev[channelId]) return prev;
            return { ...prev, [channelId]: false };
        });

        try {
            const channel = ChannelStore?.getChannel?.(channelId);
            const msgCollection = MessageStore?.getMessages?.(channelId);
            const lastMsgId =
                specificMessageId ||
                msgCollection?.last?.()?.id ||
                channel?.lastMessageId ||
                ReadStateStore?.lastMessageId?.(channelId);

            if (!lastMsgId) return;

            const anyMsgActions = MessageActions as any;
            if (typeof anyMsgActions?.ack === "function") {
                anyMsgActions.ack(channelId, lastMsgId);
            } else {
                await RestAPI.post({
                    url: `/channels/${channelId}/messages/${lastMsgId}/ack`,
                    body: { token: null },
                });
            }

            FluxDispatcher?.dispatch?.({
                type: "MESSAGE_ACK",
                channelId,
                messageId: lastMsgId,
            });
        } catch (err) {
            console.error("[FloatingDmDock] Failed to mark channel as read:", err);
        }
    };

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

    const refreshChannels = (syncInitialUnread = false) => {
        try {
            const ids: string[] = PrivateChannelSortStore?.getPrivateChannelIds?.() || [];
            const channels = ids
                .map(id => ChannelStore?.getChannel?.(id))
                .filter(c => c && (c.type === 1 || c.type === 3));
            setDmChannels(channels);

            if (syncInitialUnread && ReadStateStore?.hasUnread) {
                setUnreadMap(prev => {
                    const next = { ...prev };
                    for (const ch of channels) {
                        if (ReadStateStore.hasUnread(ch.id)) {
                            next[ch.id] = true;
                        }
                    }
                    return next;
                });
            }

            if (!selectedChannelId && channels.length > 0) {
                setSelectedChannelId(channels[0].id);
            }
        } catch (e) {
            console.error("[FloatingDmDock] refreshChannels error:", e);
        }
    };

    const formatRawMessages = (channelId: string, rawList: any[]): SimpleMessage[] => {
        const recent = rawList.slice(-30);
        const arr: SimpleMessage[] = [];
        const myId = UserStore?.getCurrentUser?.()?.id;

        for (const m of recent) {
            if (!m) continue;
            try {
                const storeUser = UserStore?.getUser?.(m.author?.id) || m.author;
                const embeds = parseEmbeds(m.embeds);
                const attachments = parseAttachments(m.attachments);
                const mentionsMap = buildMentionsMap(m.mentions);

                let forwarded: SimpleForwardedSnapshot | undefined;
                const snapshots = m.messageSnapshots || m.message_snapshots;
                const refObj = m.messageReference || m.message_reference;
                const isForwardRef = refObj?.type === 1;

                if (Array.isArray(snapshots) && snapshots.length > 0) {
                    const snapMsg = snapshots[0]?.message || snapshots[0];
                    if (snapMsg) {
                        const snapEmbeds = parseEmbeds(snapMsg.embeds);
                        const snapAttachments = parseAttachments(snapMsg.attachments);
                        const rawSnapContent = (snapMsg.content || "").trim();
                        const snapHasMedia =
                            snapEmbeds.some(e => e.videoUrl || e.imageUrl || e.thumbnailUrl) ||
                            snapAttachments.some(a => a.isImage || a.isVideo);
                        const hideSnapUrl = snapHasMedia && PURE_MEDIA_URL_REGEX.test(rawSnapContent);

                        forwarded = {
                            content: hideSnapUrl ? "" : (snapMsg.content || ""),
                            timestamp: snapMsg.timestamp
                                ? new Date(snapMsg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                : undefined,
                            embeds: snapEmbeds,
                            attachments: snapAttachments,
                            mentionsMap: buildMentionsMap(snapMsg.mentions),
                        };
                    }
                } else if (isForwardRef) {
                    forwarded = {
                        content: "[Forwarded message]",
                        embeds: [],
                        attachments: [],
                    };
                }

                let replyRef: SimpleReplyRef | undefined;
                const refId = refObj?.message_id;
                if (refId && !isForwardRef && !forwarded) {
                    const referencedMsg =
                        m.referenced_message ||
                        MessageStore?.getMessage?.(channelId, refId) ||
                        recent.find((x: any) => x?.id === refId);
                    if (referencedMsg) {
                        const refUser = UserStore?.getUser?.(referencedMsg.author?.id) || referencedMsg.author;
                        replyRef = {
                            authorName: refUser?.globalName || refUser?.username || "User",
                            content: referencedMsg.content || (referencedMsg.attachments?.length ? "[Attachment]" : "[GIF/Embed]"),
                        };
                    } else {
                        replyRef = {
                            authorName: "Original message",
                            content: "Click to view in Discord",
                        };
                    }
                }

                const trimmedContent = (m.content || "").trim();
                const hasPlayableMedia =
                    embeds.some(e => e.videoUrl || e.imageUrl || e.thumbnailUrl) ||
                    attachments.some(a => a.isImage || a.isVideo);
                const hideRawUrlText = hasPlayableMedia && PURE_MEDIA_URL_REGEX.test(trimmedContent);
                const finalContent = hideRawUrlText ? "" : (m.content || "");
                const isMentionedSelf = Boolean(
                    myId && (
                        finalContent.includes(`<@${myId}>`) ||
                        finalContent.includes(`<@!${myId}>`) ||
                        Boolean(mentionsMap[myId])
                    )
                );

                arr.push({
                    id: m.id,
                    content: finalContent,
                    authorId: m.author?.id || "",
                    authorName: storeUser?.globalName || storeUser?.username || "User",
                    authorAvatar: getUserAvatarUrl(storeUser),
                    timestamp: m.timestamp
                        ? new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : "",
                    embeds,
                    attachments,
                    mentionsMap,
                    isMentionedSelf,
                    forwarded,
                    replyRef,
                });
            } catch (msgErr) {
                console.error("[FloatingDmDock] Skipping malformed message:", msgErr, m);
            }
        }

        return arr;
    };

    const getStoreMessagesArray = (channelId: string): any[] => {
        const msgCollection = MessageStore?.getMessages?.(channelId);
        if (!msgCollection) return [];
        if (typeof msgCollection.toArray === "function") return msgCollection.toArray();
        if (Array.isArray(msgCollection._array)) return msgCollection._array;
        if (Array.isArray(msgCollection)) return msgCollection;
        return [];
    };

    const syncMessagesFromStore = (channelId: string) => {
        try {
            const rawList = getStoreMessagesArray(channelId);
            if (rawList.length > 0) {
                setMessages(formatRawMessages(channelId, rawList));
            }
        } catch (e) {
            console.error("[FloatingDmDock] syncMessagesFromStore error:", e);
        }
    };

    const loadMessages = async (channelId: string) => {
        const existing = getStoreMessagesArray(channelId);
        if (existing.length > 0) {
            setMessages(formatRawMessages(channelId, existing));
            markChannelAsRead(channelId);
            return;
        }

        setIsLoadingMessages(true);
        try {
            if (typeof MessageActions?.fetchMessages === "function") {
                await MessageActions.fetchMessages({ channelId, limit: 30 });
                const afterFetch = getStoreMessagesArray(channelId);
                if (afterFetch.length > 0) {
                    setMessages(formatRawMessages(channelId, afterFetch));
                    markChannelAsRead(channelId);
                    return;
                }
            }

            const res = await RestAPI.get({
                url: `/channels/${channelId}/messages`,
                query: { limit: 30 },
            });
            const apiMsgs = Array.isArray(res?.body) ? [...res.body].reverse() : [];
            setMessages(formatRawMessages(channelId, apiMsgs));
            const lastId = apiMsgs[apiMsgs.length - 1]?.id;
            markChannelAsRead(channelId, lastId);
        } catch (e) {
            console.error("[FloatingDmDock] loadMessages error:", e);
        } finally {
            setIsLoadingMessages(false);
        }
    };

    React.useEffect(() => {
        refreshChannels(true);

        const onMessageCreate = (event: any) => {
            const msg = event.message;
            if (!msg) return;
            const channel = ChannelStore?.getChannel?.(msg.channel_id);
            if (!channel || (channel.type !== 1 && channel.type !== 3)) return;

            refreshChannels(false);

            const myId = UserStore?.getCurrentUser?.()?.id;
            const isFromOtherUser = msg.author?.id && msg.author.id !== myId;

            if (msg.channel_id === selectedChannelId) {
                const storeArr = getStoreMessagesArray(msg.channel_id);
                if (storeArr.length > 0) {
                    setMessages(formatRawMessages(msg.channel_id, storeArr));
                } else {
                    setMessages(prev => {
                        if (prev.some(m => m.id === msg.id)) return prev;
                        return [...prev, ...formatRawMessages(msg.channel_id, [msg])].slice(-30);
                    });
                }

                if (isOpen) {
                    markChannelAsRead(msg.channel_id, msg.id);
                } else if (isFromOtherUser) {
                    setUnreadMap(prev => ({ ...prev, [msg.channel_id]: true }));
                }
            } else if (isFromOtherUser) {
                setUnreadMap(prev => ({ ...prev, [msg.channel_id]: true }));
            }
        };

        const onMessageUpdate = (event: any) => {
            const msg = event.message;
            if (msg?.channel_id === selectedChannelId) {
                syncMessagesFromStore(msg.channel_id);
            }
        };

        const onMessageAck = (event: any) => {
            if (event?.channelId) {
                setUnreadMap(prev => {
                    if (!prev[event.channelId]) return prev;
                    return { ...prev, [event.channelId]: false };
                });
            }
        };

        FluxDispatcher?.subscribe?.("MESSAGE_CREATE", onMessageCreate);
        FluxDispatcher?.subscribe?.("MESSAGE_UPDATE", onMessageUpdate);
        FluxDispatcher?.subscribe?.("MESSAGE_ACK", onMessageAck);
        return () => {
            FluxDispatcher?.unsubscribe?.("MESSAGE_CREATE", onMessageCreate);
            FluxDispatcher?.unsubscribe?.("MESSAGE_UPDATE", onMessageUpdate);
            FluxDispatcher?.unsubscribe?.("MESSAGE_ACK", onMessageAck);
        };
    }, [selectedChannelId, isOpen]);

    React.useEffect(() => {
        setReplyingTo(null);
        setMessages([]);
        if (selectedChannelId && isOpen) {
            loadMessages(selectedChannelId);
        }
    }, [selectedChannelId, isOpen]);

    React.useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    React.useEffect(() => {
        if (!dropdownOpen) return;
        const handleOutsideClick = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, [dropdownOpen]);

    React.useEffect(() => {
        if (!lightboxMedia) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setLightboxMedia(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [lightboxMedia]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || !selectedChannelId) return;

        const text = inputValue.trim();
        const targetReply = replyingTo;
        setInputValue("");
        setReplyingTo(null);

        const body: Record<string, any> = {
            content: text,
            nonce: Date.now().toString(),
        };

        if (targetReply) {
            body.message_reference = {
                channel_id: selectedChannelId,
                message_id: targetReply.id,
            };
        }

        try {
            const res = await RestAPI.post({
                url: `/channels/${selectedChannelId}/messages`,
                body,
            });
            if (res?.body) {
                setMessages(prev => {
                    if (prev.some(m => m.id === res.body.id)) return prev;
                    return [...prev, ...formatRawMessages(selectedChannelId, [res.body])].slice(-30);
                });
            }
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

    const startReply = (msg: SimpleMessage) => {
        setReplyingTo(msg);
        inputRef.current?.focus();
    };

    const currentUserId = UserStore?.getCurrentUser?.()?.id;
    const hasUnread = Object.values(unreadMap).some(Boolean);
    const activeChannel = dmChannels.find(c => c.id === selectedChannelId);

    const bgUrl = (backgroundImageUrl || "").trim();
    const dimOpacity = typeof backgroundDimOpacity === "number"
        ? Math.max(0, Math.min(0.95, backgroundDimOpacity))
        : 0.65;
    const bubbleAlpha = typeof messageBubbleOpacity === "number"
        ? Math.max(0, Math.min(1, messageBubbleOpacity))
        : 0.8;
    const parsedPing = parseHexToRgb(pingColorHex);

    const dockStyle: React.CSSProperties & Record<string, string> = {
        left: `${position.x}px`,
        top: `${position.y}px`,
        "--dm-bubble-alpha": String(bubbleAlpha),
        "--dm-ping-hex": parsedPing.hex,
        "--dm-ping-rgb": parsedPing.rgb,
    };

    if (bgUrl) {
        const safeUrl = bgUrl.replace(/"/g, '\\"');
        dockStyle.backgroundImage = `linear-gradient(rgba(15, 16, 20, ${dimOpacity}), rgba(15, 16, 20, ${dimOpacity})), url("${safeUrl}")`;
        dockStyle.backgroundSize = "100% 100%, contain";
        dockStyle.backgroundPosition = "center, center";
        dockStyle.backgroundRepeat = "no-repeat, no-repeat";
    }

    return React.createElement(
        React.Fragment,
        null,
        React.createElement("style", null, STYLES),
        React.createElement(
            "button",
            {
                className: "dm-toggle-btn",
                onClick: () => setIsOpen(prev => !prev),
            },
            React.createElement("span", null, isOpen ? "Close DMs" : "DMs"),
            hasUnread && React.createElement("span", { className: "dm-toggle-dot", title: "Unread DM" })
        ),
        isOpen &&
            React.createElement(
                "div",
                {
                    className: `dm-dock ${bgUrl ? "dm-dock-has-bg" : ""}`,
                    style: dockStyle,
                },
                React.createElement(
                    "div",
                    { className: "dm-header", onMouseDown: handleMouseDown },
                    React.createElement(
                        "div",
                        {
                            className: "dm-picker-wrapper",
                            ref: pickerRef,
                            onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
                        },
                        React.createElement(
                            "button",
                            {
                                type: "button",
                                className: `dm-picker-trigger ${hasUnread ? "dm-picker-trigger-has-unread" : ""}`,
                                onClick: () => setDropdownOpen(prev => !prev),
                            },
                            React.createElement(
                                "div",
                                { className: "dm-picker-trigger-left" },
                                React.createElement("img", {
                                    className: "dm-picker-avatar",
                                    src: getChannelAvatarUrl(activeChannel),
                                    alt: "",
                                }),
                                React.createElement(
                                    "span",
                                    { className: "dm-picker-label" },
                                    getChannelLabel(activeChannel)
                                )
                            ),
                            React.createElement(
                                "div",
                                { className: "dm-picker-trigger-right" },
                                hasUnread && React.createElement("span", { className: "dm-unread-dot", title: "Unread DM" }),
                                React.createElement("span", { className: "dm-picker-caret" }, dropdownOpen ? "▲" : "▼")
                            )
                        ),
                        dropdownOpen &&
                            React.createElement(
                                "div",
                                { className: "dm-picker-menu" },
                                dmChannels.map(ch => {
                                    const isSelected = ch.id === selectedChannelId;
                                    const isUnread = Boolean(unreadMap[ch.id]);
                                    return React.createElement(
                                        "button",
                                        {
                                            key: ch.id,
                                            type: "button",
                                            className: `dm-picker-item ${isSelected ? "dm-picker-item-active" : ""} ${isUnread ? "dm-picker-item-unread" : ""}`,
                                            onClick: () => {
                                                setSelectedChannelId(ch.id);
                                                setDropdownOpen(false);
                                                markChannelAsRead(ch.id);
                                            },
                                        },
Use code with caution.
                                React.createElement(
                                    "div",
                                    { className: "dm-picker-item-left" },
                                    React.createElement("img", {
                                        className: "dm-picker-avatar",
                                        src: getChannelAvatarUrl(ch),
                                        alt: "",
                                    }),
                                    React.createElement(
                                        "span",
                                        { className: "dm-picker-label" },
                                        getChannelLabel(ch)
                                    )
                                ),
                                isUnread && React.createElement("span", { className: "dm-unread-dot", title: "Unread message" })
                            );
                        })
                    )
            ),
            React.createElement(
                "button",
                {
                    onClick: () => setIsOpen(false),
                    onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
                    style: {
                        background: "none",
                        border: "none",
                        color: "var(--interactive-normal, #b5bac1)",
                        cursor: "pointer",
                        fontSize: "16px",
                        flexShrink: 0,
                    },
                },
                "✕"
            )
        ),
        React.createElement(
            "div",
            { className: "dm-messages" },
            messages.length === 0 &&
                React.createElement(
                    "div",
                    { className: "dm-empty-state" },
                    isLoadingMessages ? "Loading messages..." : "No messages found in this DM."
                ),
            messages.map(m =>
                React.createElement(
                    "div",
                    {
                        key: m.id,
                        className: `dm-msg ${m.authorId === currentUserId ? "dm-msg-self" : ""} ${m.isMentionedSelf ? "dm-msg-mentioned" : ""}`,
                    },
                    m.replyRef &&
                        React.createElement(
                            "div",
                            { className: "dm-msg-reply-ref" },
                            React.createElement("span", null, "↳"),
                            React.createElement("strong", null, `@${m.replyRef.authorName}:`),
                            React.createElement("span", null, m.replyRef.content)
                        ),
                    React.createElement(
                        "div",
                        { className: "dm-msg-row" },
                        React.createElement("img", {
                            className: "dm-msg-avatar",
                            src: m.authorAvatar,
                            alt: m.authorName,
                        }),
                        React.createElement(
                            "div",
                            { className: "dm-msg-body" },
                            React.createElement(
                                "div",
                                { className: "dm-msg-meta" },
                                React.createElement("span", { className: "dm-msg-author" }, m.authorName),
                                React.createElement(
                                    "div",
                                    { className: "dm-msg-meta-right" },
                                    React.createElement(
                                        "button",
                                        {
                                            type: "button",
                                            className: "dm-reply-action-btn",
                                            title: "Reply to message",
                                            onClick: () => startReply(m),
                                        },
                                        "↩ Reply"
                                    ),
                                    React.createElement("span", null, m.timestamp)
                                )
                            ),
                            m.content &&
                                React.createElement(
                                    "div",
                                    null,
                                    renderMessageContent(m.content, m.mentionsMap, currentUserId)
                                ),
                            renderAttachmentsAndEmbeds(m.attachments, m.embeds, setLightboxMedia),
                            m.forwarded &&
                                React.createElement(
                                    "div",
                                    { className: "dm-forwarded-box" },
                                    React.createElement(
                                        "div",
                                        { className: "dm-forwarded-header" },
                                        React.createElement("span", null, "↪ Forwarded"),
                                        m.forwarded.timestamp &&
                                            React.createElement("span", null, `• ${m.forwarded.timestamp}`)
                                    ),
                                    m.forwarded.content &&
                                        React.createElement(
                                            "div",
                                            null,
                                            renderMessageContent(
                                                m.forwarded.content,
                                                m.forwarded.mentionsMap,
                                                currentUserId
                                            )
                                        ),
                                    renderAttachmentsAndEmbeds(
                                        m.forwarded.attachments,
                                        m.forwarded.embeds,
                                        setLightboxMedia
                                    )
                                )
                        )
                    )
                )
            ),
            React.createElement("div", { ref: messagesEndRef })
        ),
        replyingTo &&
            React.createElement(
                "div",
                { className: "dm-reply-banner" },
                React.createElement(
                    "span",
                    { className: "dm-reply-banner-text" },
                    "Replying to ",
                    React.createElement("strong", null, `@${replyingTo.authorName}`),
                    `: ${replyingTo.content || (replyingTo.forwarded ? "[Forwarded message]" : "[Media]")}`
                ),
                React.createElement(
                    "button",
                    {
                        type: "button",
                        className: "dm-reply-cancel-btn",
                        title: "Cancel reply",
                        onClick: () => setReplyingTo(null),
                    },
                    "✕"
                )
            ),
        React.createElement(
            "form",
            { className: "dm-form", onSubmit: handleSend },
            React.createElement("input", {
                ref: inputRef,
                type: "text",
                placeholder: replyingTo ? `Reply to @${replyingTo.authorName}...` : "Message...",
                value: inputValue,
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value),
            }),
            React.createElement("button", { type: "submit" }, "Send")
        )
    ),
lightboxMedia &&
    React.createElement(
        "div",
        {
            className: "dm-lightbox-overlay",
            onClick: () => setLightboxMedia(null),
        },
        React.createElement(
            "button",
            {
                type: "button",
                className: "dm-lightbox-close-btn",
                title: "Close (Esc)",
                onClick: () => setLightboxMedia(null),
            },
            "✕"
        ),
        React.createElement(
            "div",
            {
                className: "dm-lightbox-content",
                onClick: (e: React.MouseEvent) => e.stopPropagation(),
            },
            React.createElement("img", {
                className: "dm-lightbox-img",
                src: lightboxMedia.url,
                alt: lightboxMedia.alt || "Enlarged image",
            }),
            React.createElement(
                "div",
                { className: "dm-lightbox-footer" },
                React.createElement(
                    "a",
                    {
                        className: "dm-lightbox-link",
                        href: lightboxMedia.url,
                        target: "_blank",
                        rel: "noreferrer",
                    },
                    "Open Original"
                )
            )
        )
    )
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
    root.render(React.createElement(FloatingDmDock));
} else if (typeof anyCommon.ReactDOM?.render === "function") {
    anyCommon.ReactDOM.render(React.createElement(FloatingDmDock), container);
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
