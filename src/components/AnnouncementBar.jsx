import { useState } from "react";
import "../styles/AnnouncementBar.css";

export default function AnnouncementBar({ message, perks }) {
  const [open, setOpen] = useState(true);

  return (
    <header className="announce">
      {open && (
        <div className="announce__notice">
          <p>{message}</p>
          <button className="announce__close" onClick={() => setOpen(false)} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}
      <div className="announce__perks">
        <p>{perks}</p>
      </div>
    </header>
  );
}
