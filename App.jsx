import { useState } from "react";

const INITIAL_TEAMS = [
  { name: "Palmeiras", country: "BRA", flag: "🇧🇷", pts: 57, status: "zone" },
  { name: "Flamengo", country: "BRA", flag: "🇧🇷", pts: 55, status: "classified" },
  { name: "Liga de Quito", country: "ECU", flag: "🇪🇨", pts: 44, status: "out" },
  { name: "Estudiantes de LP", country: "ARG", flag: "🇦🇷", pts: 36, status: "out" },
  { name: "Racing Club", country: "ARG", flag: "🇦🇷", pts: 35, status: "out" },
  { name: "São Paulo", country: "BRA", flag: "🇧🇷", pts: 25, status: "zone" },
  { name: "Peñarol", country: "URU", flag: "🇺🇾", pts: 24, status: "out" },
  { name: "Vélez Sarsfield", country: "ARG", flag: "🇦🇷", pts: 24, status: "out" },
  { name: "River Plate", country: "ARG", flag: "🇦🇷", pts: 23, status: "out" },
  { name: "Universitario", country: "PER", flag: "🇵🇪", pts: 22, status: "out" },
  { name: "Independiente del Valle", country: "ECU", flag: "🇪🇨", pts: 21, status: "out" },
  { name: "Botafogo", country: "BRA", flag: "🇧🇷", pts: 21, status: "out" },
  { name: "Cerro Porteño", country: "PAR", flag: "🇵🇾", pts: 21, status: "out" },
  { name: "Libertad", country: "PAR", flag: "🇵🇾", pts: 20, status: "out" },
  { name: "Bolívar", country: "BOL", flag: "🇧🇴", pts: 19, status: "out" },
  { name: "Nacional", country: "URU", flag: "🇺🇾", pts: 17, status: "out" },
  { name: "Atlético Nacional", country: "COL", flag: "🇨🇴", pts: 17, status: "out" },
  { name: "Internacional", country: "BRA", flag: "🇧🇷", pts: 17, status: "out" },
  { name: "Sporting Cristal", country: "PER", flag: "🇵🇪", pts: 16, status: "out" },
  { name: "Independiente Rivadavia", country: "ARG", flag: "🇦🇷", pts: 16, status: "out" },
  { name: "Corinthians", country: "BRA", flag: "🇧🇷", pts: 16, status: "out" },
  { name: "Universidad de Chile", country: "CHI", flag: "🇨🇱", pts: 13, status: "out" },
  { name: "Barcelona SC", country: "ECU", flag: "🇪🇨", pts: 10, status: "out" },
  { name: "Rosario Central", country: "ARG", flag: "🇦🇷", pts: 10, status: "out" },
  { name: "Boca Juniors", country: "ARG", flag: "🇦🇷", pts: 9, status: "out" },
];

const FLAG_MAP = {
  ARG: "🇦🇷", BRA: "🇧🇷", URU: "🇺🇾", ECU: "🇪🇨", COL: "🇨🇴",
  CHI: "🇨🇱", PER: "🇵🇪", PAR: "🇵🇾", BOL: "🇧🇴", VEN: "🇻🇪",
};

const COUNTRY_FILTERS = [
  { key: "all", label: "Todos" },
  { key: "ARG", label: "🇦🇷 Argentina" },
  { key: "BRA", label: "🇧🇷 Brasil" },
  { key: "URU", label: "🇺🇾 Uruguay" },
  { key: "ECU", label: "🇪🇨 Ecuador" },
  { key: "OTHER", label: "Otros" },
];

const STATUS_COLORS = {
  classified: { dot: "#16a34a", bar: "#16a34a", tag: { bg: "#dcfce7", color: "#15803d" } },
  zone: { dot: "#d97706", bar: "#d97706" },
  out: { dot: "#9ca3af", bar: "#9ca3af" },
};

export default function App() {
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [lastUpdated, setLastUpdated] = useState("Mayo 2026 (datos iniciales)");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  const sorted = [...teams].sort((a, b) => b.pts - a.pts);
  const maxPts = sorted[0]?.pts || 1;

  const filtered = sorted.filter((t) => {
    if (filter === "all") return true;
    if (filter === "OTHER") return !["ARG", "BRA", "URU", "ECU"].includes(t.country);
    return t.country === filter;
  });

  const classified = teams.filter((t) => t.status === "classified").length;
  const zoneLeaders = sorted.filter((t) => t.status === "zone").slice(0, 2).map((t) => t.name).join(" y ") || "—";

  async function fetchWithSearch(messages, tools) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        tools,
        messages,
      }),
    });
    return res.json();
  }

  async function updateRanking() {
    setLoading(true);
    setError(null);
    setLoadingStep("Buscando datos actualizados...");

    const tools = [{ type: "web_search_20250305", name: "web_search" }];

    const systemPrompt = `Eres un asistente deportivo especializado. El usuario quiere el ranking CONMEBOL actualizado para el Mundial de Clubes 2029.

Busca en la web los datos más recientes del "ranking CONMEBOL Mundial Clubes 2029" y devuelve ÚNICAMENTE un JSON válido con esta estructura exacta, sin texto adicional, sin markdown, sin backticks:

{
  "updatedAt": "descripción de hasta qué fecha/jornada están actualizados los datos",
  "teams": [
    {"name": "Nombre del club", "country": "COD", "pts": 00, "status": "classified|zone|out"}
  ]
}

Reglas:
- status "classified" = ya clasificado como campeón de Libertadores
- status "zone" = dentro de los 2 mejores del ranking (sin ser campeón)  
- status "out" = fuera de zona de clasificación por ranking
- country = código de 3 letras: ARG, BRA, URU, ECU, COL, CHI, PER, PAR, BOL, VEN
- Incluye todos los equipos que aparezcan en el ranking (al menos 20)
- Ordena por puntos de mayor a menor
- Solo JSON, nada más`;

    try {
      // First call — may trigger web search
      let data = await fetchWithSearch(
        [{ role: "user", content: "Dame el ranking CONMEBOL actualizado para el Mundial de Clubes 2029 en JSON." }],
        tools
      );

      // Agentic loop: keep going while Claude wants to use tools
      let messages = [
        { role: "user", content: "Dame el ranking CONMEBOL actualizado para el Mundial de Clubes 2029 en JSON." },
      ];

      while (data.stop_reason === "tool_use") {
        setLoadingStep("Procesando resultados de búsqueda...");
        const toolUses = data.content.filter((b) => b.type === "tool_use");
        const toolResults = toolUses.map((tu) => ({
          type: "tool_result",
          tool_use_id: tu.id,
          content: tu.type === "tool_use" ? JSON.stringify(tu.input) : "",
        }));

        messages = [
          ...messages,
          { role: "assistant", content: data.content },
          { role: "user", content: toolResults },
        ];

        setLoadingStep("Analizando datos del ranking...");
        data = await fetchWithSearch(messages, tools);
      }

      setLoadingStep("Actualizando tabla...");

      const textBlock = data.content.find((b) => b.type === "text");
      if (!textBlock) throw new Error("No se recibió respuesta de texto.");

      let raw = textBlock.text.trim();
      raw = raw.replace(/```json|```/g, "").trim();

      const parsed = JSON.parse(raw);
      if (!parsed.teams || !Array.isArray(parsed.teams)) throw new Error("Formato de respuesta inválido.");

      const newTeams = parsed.teams.map((t) => ({
        ...t,
        flag: FLAG_MAP[t.country] || "🏳️",
        status: t.status || "out",
      }));

      setTeams(newTeams);
      setLastUpdated(parsed.updatedAt || new Date().toLocaleDateString("es-AR"));
    } catch (e) {
      setError("No se pudo actualizar el ranking. Intenta de nuevo en unos segundos.");
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  }

  return (
    <div style={{ padding: "1.25rem 0", fontFamily: "system-ui, sans-serif", maxWidth: 680 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 3px", color: "#111" }}>
            Ranking CONMEBOL — Mundial de Clubes 2029
          </h1>
          <p style={{ fontSize: 12, color: "#666", margin: 0 }}>
            Puntos acumulados en Copa Libertadores (2025–2028)
          </p>
        </div>
        <button
          onClick={updateRanking}
          disabled={loading}
          style={{
            display: "flex", alignItems: "center", gap: 7,
            background: loading ? "#f3f4f6" : "#16a34a",
            color: loading ? "#9ca3af" : "#fff",
            border: "none", borderRadius: 8, padding: "8px 16px",
            fontSize: 13, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
            transition: "background 0.2s",
          }}
        >
          {loading ? (
            <>
              <span style={{ display: "inline-block", width: 14, height: 14, border: "2px solid #d1d5db", borderTopColor: "#6b7280", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
              Actualizando...
            </>
          ) : (
            <> ↻ Actualizar ranking</>
          )}
        </button>
      </div>

      {/* Loading step */}
      {loading && loadingStep && (
        <div style={{ fontSize: 12, color: "#6b7280", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ display: "inline-block", width: 8, height: 8, background: "#16a34a", borderRadius: "50%", animation: "pulse 1s ease-in-out infinite" }} />
          {loadingStep}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ background: "#fef2f2", color: "#b91c1c", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: "1rem", border: "1px solid #fecaca" }}>
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: "1.25rem" }}>
        {[
          { label: "Clasificados", value: `${classified} / 6`, sub: "Flamengo (campeón 2025)" },
          { label: "Cupos por ranking", value: "2", sub: `Líderes: ${zoneLeaders}` },
          { label: "Libertadores restantes", value: "3", sub: "2026, 2027 y 2028" },
        ].map((c) => (
          <div key={c.label} style={{ background: "#f9fafb", borderRadius: 8, padding: "10px 14px" }}>
            <div style={{ fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 600, color: "#111" }}>{c.value}</div>
            <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: 16, marginBottom: "0.75rem", flexWrap: "wrap" }}>
        {[
          { color: "#16a34a", label: "Clasificado (campeón Libertadores)" },
          { color: "#d97706", label: "Zona de clasificación por ranking" },
          { color: "#d1d5db", label: "Fuera de zona" },
        ].map((l) => (
          <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#6b7280" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: l.color, flexShrink: 0 }} />
            {l.label}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, marginBottom: "1rem", flexWrap: "wrap" }}>
        {COUNTRY_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              background: filter === f.key ? "#f3f4f6" : "transparent",
              border: filter === f.key ? "1px solid #d1d5db" : "1px solid #e5e7eb",
              borderRadius: 8, padding: "5px 12px", fontSize: 12,
              color: filter === f.key ? "#111" : "#6b7280",
              cursor: "pointer", fontWeight: filter === f.key ? 600 : 400,
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
            <th style={{ width: 32, textAlign: "left", padding: "7px 8px", fontSize: 11, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.04em" }}>#</th>
            <th style={{ textAlign: "left", padding: "7px 8px", fontSize: 11, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.04em" }}>Club</th>
            <th style={{ textAlign: "right", padding: "7px 8px", fontSize: 11, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.04em" }}>Pts</th>
            <th style={{ textAlign: "right", padding: "7px 8px", width: 90, fontSize: 11, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.04em" }}></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((team, i) => {
            const globalRank = sorted.findIndex((t) => t.name === team.name) + 1;
            const sc = STATUS_COLORS[team.status] || STATUS_COLORS.out;
            const pct = Math.round((team.pts / maxPts) * 100);
            const isClassified = team.status === "classified";
            const isZone = team.status === "zone";

            const showDivider =
              !isClassified && !isZone &&
              i > 0 &&
              (filtered[i - 1].status === "classified" || filtered[i - 1].status === "zone");

            return (
              <>
                {showDivider && (
                  <tr key={`div-${team.name}`}>
                    <td colSpan={4} style={{ padding: "4px 8px", borderTop: "1.5px dashed #e5e7eb" }}>
                      <span style={{ fontSize: 10, color: "#d1d5db", fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                        — Fuera de zona de clasificación —
                      </span>
                    </td>
                  </tr>
                )}
                <tr key={team.name} style={{ borderBottom: "1px solid #f9fafb" }}>
                  <td style={{ padding: "9px 8px", color: "#9ca3af", fontSize: 12 }}>{globalRank}</td>
                  <td style={{ padding: "9px 8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: sc.dot, flexShrink: 0 }} />
                      <span style={{ fontSize: 15 }}>{team.flag}</span>
                      <span style={{ fontWeight: 600, color: "#111", fontSize: 13 }}>{team.name}</span>
                      {isClassified && (
                        <span style={{ background: "#dcfce7", color: "#15803d", fontSize: 10, padding: "2px 7px", borderRadius: 10, fontWeight: 600 }}>
                          Clasificado
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: "9px 8px", textAlign: "right", fontWeight: 600, fontSize: 15, color: "#111" }}>{team.pts}</td>
                  <td style={{ padding: "9px 8px", textAlign: "right" }}>
                    <div style={{ width: 80, height: 6, background: "#f3f4f6", borderRadius: 3, display: "inline-block", overflow: "hidden", verticalAlign: "middle" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: sc.bar, borderRadius: 3, transition: "width 0.4s ease" }} />
                    </div>
                  </td>
                </tr>
              </>
            );
          })}
        </tbody>
      </table>

      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: "1rem", textAlign: "right" }}>
        Última actualización: {lastUpdated}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}
