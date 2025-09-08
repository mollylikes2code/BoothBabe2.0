// src/components/BottomNav.jsx
import React from "react";
import { Planet, Moon, Sparkles, ShootingStar, Galaxy } from "./icons/CelestialIcons.jsx";

function Tab({ label, Icon, active, onClick }) {
  return (
    <button
      type="button"
      className={"bb-tab" + (active ? " bb-tab--active" : "")}
      onClick={onClick}
      aria-pressed={active}
    >
      <span className="bb-tab__iconwrap">
        <Icon className="bb-tab__icon" />
      </span>
      <span className="bb-tab__label">{label}</span>
    </button>
  );
}

export default function BottomNav({ active = "sales", onSelect }) {
  const mk = (k, label, Ico) => (
    <Tab
      key={k}
      label={label}
      Icon={Ico}
      active={active === k}
      onClick={() => onSelect?.(k)}
    />
  );

  return (
    <nav className="bb-rail">
      <div className="bb-rail__track">
        {mk("event", "Event", Planet)}
        {mk("sales", "Sales", Moon)}
        {mk("snapshot", "Snapshot", Sparkles)}
        {mk("add-fabric", "Add Fabric", ShootingStar)}
        {mk("product-settings", "Product Settings", Galaxy)}
      </div>
    </nav>
  );
}
