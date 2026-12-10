import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";

type AssetType = "Laptop" | "Desktop" | "Monitor" | "Printer" | "Peripheral" | "Network" | "Other";
type AssetStatus = "In Use" | "Spare" | "Repair";

type Asset = {
  id: string;
  tag: string;
  type: AssetType;
  brand: string;
  model: string;
  serial: string;
  assignedUser: string;
  location: string;
  status: AssetStatus;
  notes: string;
  updatedAt: string;
};

const STORAGE_KEY = "it-asset-inventory-v1";
const TYPES: AssetType[] = ["Laptop", "Desktop", "Monitor", "Printer", "Peripheral", "Network", "Other"];
const STATUSES: AssetStatus[] = ["In Use", "Spare", "Repair"];

const seed: Asset[] = [
  {
    id: crypto.randomUUID(),
    tag: "LAP-001",
    type: "Laptop",
    brand: "Dell",
    model: "Latitude 5540",
    serial: "DL5540-88921",
    assignedUser: "riya.sharma",
    location: "Bangalore HQ",
    status: "In Use",
    notes: "Issued on join — Win11 image",
    updatedAt: new Date().toISOString(),
  },
  {
    id: crypto.randomUUID(),
    tag: "PRT-014",
    type: "Printer",
    brand: "HP",
    model: "LaserJet Pro M404",
    serial: "HP404-1182",
    assignedUser: "Shared — Floor 2",
    location: "Floor 2 Print Bay",
    status: "In Use",
    notes: "Toner last replaced last week",
    updatedAt: new Date().toISOString(),
  },
  {
    id: crypto.randomUUID(),
    tag: "LAP-022",
    type: "Laptop",
    brand: "Lenovo",
    model: "ThinkPad E14",
    serial: "LN-E14-44109",
    assignedUser: "",
    location: "IT Store Room",
    status: "Spare",
    notes: "Ready for next hire",
    updatedAt: new Date().toISOString(),
  },
  {
    id: crypto.randomUUID(),
    tag: "MON-008",
    type: "Monitor",
    brand: "LG",
    model: "27UP850",
    serial: "LG27-90211",
    assignedUser: "amit.patel",
    location: "Bangalore HQ",
    status: "Repair",
    notes: "Flickering — sent to vendor",
    updatedAt: new Date().toISOString(),
  },
];

const emptyForm = {
  tag: "",
  type: "Laptop" as AssetType,
  brand: "",
  model: "",
  serial: "",
  assignedUser: "",
  location: "",
  status: "Spare" as AssetStatus,
  notes: "",
};

function loadAssets(): Asset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Asset[];
    return Array.isArray(parsed) && parsed.length ? parsed : seed;
  } catch {
    return seed;
  }
}

export default function App() {
  const [assets, setAssets] = useState<Asset[]>(() => loadAssets());
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | AssetStatus>("All");
  const [typeFilter, setTypeFilter] = useState<"All" | AssetType>("All");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
  }, [assets]);

  const counts = useMemo(() => {
    return {
      total: assets.length,
      inUse: assets.filter((a) => a.status === "In Use").length,
      spare: assets.filter((a) => a.status === "Spare").length,
      repair: assets.filter((a) => a.status === "Repair").length,
    };
  }, [assets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets
      .filter((a) => (statusFilter === "All" ? true : a.status === statusFilter))
      .filter((a) => (typeFilter === "All" ? true : a.type === typeFilter))
      .filter((a) => {
        if (!q) return true;
        return [a.tag, a.serial, a.assignedUser, a.brand, a.model, a.location, a.notes]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.tag.localeCompare(b.tag));
  }, [assets, query, statusFilter, typeFilter]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.tag.trim() || !form.serial.trim()) {
      alert("Asset tag and serial number are required.");
      return;
    }
    const payload: Asset = {
      id: editingId ?? crypto.randomUUID(),
      tag: form.tag.trim(),
      type: form.type,
      brand: form.brand.trim(),
      model: form.model.trim(),
      serial: form.serial.trim(),
      assignedUser: form.assignedUser.trim(),
      location: form.location.trim(),
      status: form.status,
      notes: form.notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    setAssets((prev) => {
      if (editingId) return prev.map((a) => (a.id === editingId ? payload : a));
      return [payload, ...prev];
    });
    resetForm();
  }

  function editAsset(asset: Asset) {
    setEditingId(asset.id);
    setForm({
      tag: asset.tag,
      type: asset.type,
      brand: asset.brand,
      model: asset.model,
      serial: asset.serial,
      assignedUser: asset.assignedUser,
      location: asset.location,
      status: asset.status,
      notes: asset.notes,
    });
  }

  function removeAsset(id: string) {
    if (!confirm("Delete this asset record?")) return;
    setAssets((prev) => prev.filter((a) => a.id !== id));
    if (editingId === id) resetForm();
  }

  function exportCsv() {
    const headers = [
      "Tag",
      "Type",
      "Brand",
      "Model",
      "Serial",
      "Assigned User",
      "Location",
      "Status",
      "Notes",
      "Updated At",
    ];
    const rows = assets.map((a) =>
      [a.tag, a.type, a.brand, a.model, a.serial, a.assignedUser, a.location, a.status, a.notes, a.updatedAt]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "it-asset-inventory.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">IT Support Demo</p>
          <h1>IT Asset Inventory Tracker</h1>
          <p className="lede">
            Log laptops, printers, and peripherals with serial numbers, assigned users, and
            status — In Use, Spare, or Repair.
          </p>
        </div>
        <button type="button" className="ghost" onClick={exportCsv}>
          Export CSV
        </button>
      </header>

      <section className="stats">
        <article>
          <span>Total</span>
          <strong>{counts.total}</strong>
        </article>
        <article>
          <span>In Use</span>
          <strong>{counts.inUse}</strong>
        </article>
        <article>
          <span>Spare</span>
          <strong>{counts.spare}</strong>
        </article>
        <article>
          <span>Repair</span>
          <strong>{counts.repair}</strong>
        </article>
      </section>

      <div className="layout">
        <form className="panel form" onSubmit={onSubmit}>
          <h2>{editingId ? "Edit asset" : "Add asset"}</h2>
          <label>
            Asset tag *
            <input
              value={form.tag}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              placeholder="LAP-031"
              required
            />
          </label>
          <div className="row">
            <label>
              Type
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as AssetType })}
              >
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AssetStatus })}
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <label>
              Brand
              <input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Dell"
              />
            </label>
            <label>
              Model
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="Latitude 5540"
              />
            </label>
          </div>
          <label>
            Serial number *
            <input
              value={form.serial}
              onChange={(e) => setForm({ ...form, serial: e.target.value })}
              placeholder="SN-XXXX"
              required
            />
          </label>
          <label>
            Assigned user
            <input
              value={form.assignedUser}
              onChange={(e) => setForm({ ...form, assignedUser: e.target.value })}
              placeholder="first.last or Shared"
            />
          </label>
          <label>
            Location
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Bangalore HQ / Store Room"
            />
          </label>
          <label>
            Notes
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              placeholder="Warranty, accessories, repair ticket…"
            />
          </label>
          <div className="actions">
            <button type="submit">{editingId ? "Save changes" : "Add to inventory"}</button>
            {editingId ? (
              <button type="button" className="ghost" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <section className="panel list">
          <div className="toolbar">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tag, serial, user…"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "All" | AssetStatus)}
            >
              <option value="All">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "All" | AssetType)}
            >
              <option value="All">All types</option>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Type</th>
                  <th>Serial</th>
                  <th>User</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((asset) => (
                  <tr key={asset.id}>
                    <td>
                      <strong>{asset.tag}</strong>
                      <div className="muted">
                        {asset.brand} {asset.model}
                      </div>
                    </td>
                    <td>{asset.type}</td>
                    <td>
                      <code>{asset.serial}</code>
                    </td>
                    <td>
                      {asset.assignedUser || "—"}
                      <div className="muted">{asset.location || "No location"}</div>
                    </td>
                    <td>
                      <span className={`pill status-${asset.status.replace(" ", "").toLowerCase()}`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="row-actions">
                      <button type="button" className="link" onClick={() => editAsset(asset)}>
                        Edit
                      </button>
                      <button type="button" className="link danger" onClick={() => removeAsset(asset.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {!filtered.length ? (
                  <tr>
                    <td colSpan={6} className="empty">
                      No assets match these filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <footer className="foot">
        Demo data stays in this browser only. Built for IT Support inventory workflows.
      </footer>
    </div>
  );
}
