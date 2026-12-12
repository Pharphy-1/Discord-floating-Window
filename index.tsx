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

export default definePlugin({
    name: "FloatingDmDock",
    description: "Adds a floating, draggable DM window so you can read and reply to DMs anywhere in Discord.",
    authors: [{ name: "User", id: 0n }],
    settings,

    start() {
        container = document.createElement("div");
        container.id = "vc-floating-dm-dock";
        document.body.appendChild(container);
        ReactDOM.render(<FloatingDmDock />, container);
    },

    stop() {
        if (container) {
            ReactDOM.unmountComponentAtNode(container);
            container.remove();
            container = null;
        }
    },
});
