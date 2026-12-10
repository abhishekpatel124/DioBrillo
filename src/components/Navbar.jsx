import { SearchIcon, UserIcon, BagIcon } from "./Icons.jsx";
import "../styles/Navbar.css";
import logoIcon from "../../images/logo.png";

const links = [
  { label: "Skin Care", section: "Skin", path: "/skin" },
  { label: "Perfumes", section: "Perfume", path: "/perfume" },
  { label: "Face Care", section: "Face", path: "/face" },
  { label: "Lip Care", section: "Lip", path: "/lip" },
  { label: "Hair Care", section: "Hair", path: "/hair" },
];

export default function Navbar({ bagCount, activeSection, onSectionChange, onSearch, onAccount, onBag, onAdmin }) {
  const navigate = (event, section, path) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onSectionChange(section, path);
  };

  return (
    <nav className="nav">
      <a href="/face" className="nav__logo" aria-label="Diosbrillo home" onClick={(event) => navigate(event, "Face", "/face")}>
        <img className="nav__logo-icon" src={logoIcon} alt="" />
        <span className="nav__logo-name">Diosbrillo</span>
      </a>

      <ul className="nav__links">
        {links.map(({ label, section, path }) => (
          <li key={label}>
            <a
              href={path}
              className={activeSection === section ? "nav__link is-active" : "nav__link"}
              onClick={(event) => navigate(event, section, path)}
              aria-current={activeSection === section ? "page" : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>

      <div className="nav__actions">
        <button className="nav__admin" type="button" onClick={onAdmin}>Admin login</button>
        <button aria-label="Search" onClick={onSearch}><SearchIcon /></button>
        <button aria-label="Account" onClick={onAccount}><UserIcon /></button>
        <button aria-label={`Bag, ${bagCount} items`} className="nav__bag" onClick={onBag}>
          <BagIcon />
          {bagCount > 0 && <span className="nav__badge">{bagCount}</span>}
        </button>
      </div>
    </nav>
  );
}
