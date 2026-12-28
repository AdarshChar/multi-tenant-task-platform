import { useState, useEffect } from "react";

export default function DateTimeConfirm({ value, onConfirm }) {
    const [draft, setDraft] = useState(value || "");
    const [confirmed, setConfirmed] = useState(Boolean(value));

    useEffect(() => {
        setDraft(value || "");
        setConfirmed(Boolean(value));
    }, [value]);

    function handleConfirm() {
        onConfirm(draft);
        setConfirmed(true);
    }

    return (
        <div className="datetime-picker">
            <input
                type="datetime-local"
                value={draft}
                onChange={(e) => {
                    setDraft(e.target.value);
                    setConfirmed(false);
                }}
            />
            <button
                type="button"
                onClick={handleConfirm}
                disabled={draft === value && confirmed}
            >
                {confirmed && draft !== "" ? "Confirmed" : "Confirm"}
            </button>
        </div>
    );
}