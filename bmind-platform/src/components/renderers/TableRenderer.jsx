// =============================================================================
// TableRenderer.jsx — EPIC 15
// Interprets structured JSON to render comparison and pricing tables.
// =============================================================================

import React from 'react';
import { Table as TableIcon } from 'lucide-react';

export default function TableRenderer({ columns = [], rows = [], title = '' }) {
    if (!columns.length && (!rows.length || !rows[0] || !rows[0].length)) {
        return null;
    }

    // Infer headers from first row if columns not provided
    const headers = columns.length > 0
        ? columns
        : (rows[0] || []).map((_, i) => 'Columna ' + (i + 1));

    return (
        <div className="rounded-xl border border-bmind-border/20 overflow-hidden bg-bmind-bg-card/30 mb-6 flex flex-col">
            {title && (
                <div className="px-5 py-3 border-b border-bmind-border/20 bg-black/20 shrink-0">
                    <span className="text-xs font-bold text-bmind-cyan flex items-center gap-2">
                        <TableIcon size={14} /> {title}
                    </span>
                </div>
            )}
            <div className="overflow-x-auto">
                <table className="w-full text-[12px] min-w-full">
                    <thead>
                        <tr className="border-b border-bmind-border/20 bg-white/[0.02]">
                            {headers.map((h, i) => (
                                <th
                                    key={i}
                                    className={i === 0
                                        ? 'px-5 py-3 text-left font-bold uppercase tracking-wider text-[10px] text-bmind-text'
                                        : 'px-5 py-3 text-left font-bold uppercase tracking-wider text-[10px] text-bmind-text-muted'}
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-bmind-border/10">
                        {rows.map((row, ri) => (
                            <tr key={ri} className="hover:bg-white/[0.01] transition-colors">
                                {Array.isArray(row) ? row.map((cell, ci) => (
                                    <td
                                        key={ci}
                                        className={ci === 0
                                            ? 'px-5 py-3.5 font-medium text-bmind-text text-[11px]'
                                            : 'px-5 py-3.5 text-bmind-text-dim'}
                                    >
                                        {cell}
                                    </td>
                                )) : (
                                    <td colSpan={headers.length} className="px-5 py-3.5 text-bmind-text-dim">
                                        {String(row)}
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
