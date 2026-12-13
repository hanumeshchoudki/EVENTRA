import type { Booking } from "../types";
import { categoryLabel, formatDateTime, formatPrice } from "./format";

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&apos;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

function wrapText(value: string, maxCharacters: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const tokens = words.flatMap((word) => {
    const characters = Array.from(word);
    const chunks: string[] = [];
    for (let index = 0; index < characters.length; index += maxCharacters) {
      chunks.push(characters.slice(index, index + maxCharacters).join(""));
    }
    return chunks;
  });
  const lines: string[] = [];
  let line = "";
  let truncated = false;

  for (let index = 0; index < tokens.length; index += 1) {
    const candidate = line ? `${line} ${tokens[index]}` : tokens[index];
    if (candidate.length > maxCharacters && line) {
      lines.push(line);
      line = tokens[index];
      if (lines.length === maxLines) {
        truncated = true;
        break;
      }
    } else {
      line = candidate;
    }
    if (index === tokens.length - 1) lines.push(line);
  }

  if (truncated && lines.length) {
    const last = Array.from(lines[lines.length - 1]);
    last.splice(Math.max(0, maxCharacters - 1));
    lines[lines.length - 1] = `${last.join("")}…`;
  }
  return lines.length ? lines : [""];
}

function textLines(lines: string[], x: number, lineHeight: number): string {
  return lines
    .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`)
    .join("");
}

export function createTicketSvg(booking: Booking, imageDataUri: string, verificationQrDataUri: string): string {
  const titleLines = wrapText(booking.event.name, 34, 4);
  const venueLines = wrapText(booking.event.venue, 28, 2);
  const dateLines = wrapText(formatDateTime(booking.event.starts_at), 28, 2);
  const referenceLines = wrapText(booking.reference, 26, 2);
  const cancelled = booking.status === "cancelled";
  const titleY = titleLines.length > 3 ? 174 : titleLines.length > 1 ? 190 : 220;

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="960" height="1200" viewBox="0 0 960 1200" role="img" aria-labelledby="ticket-title ticket-description">
  <title id="ticket-title">EVENTRA ticket for ${escapeXml(booking.event.name)}</title>
  <desc id="ticket-description">${escapeXml(`${booking.tickets} tickets for ${booking.event.name}. Booking reference ${booking.reference}. Scan the QR code to verify the ticket.`)}</desc>
  <defs>
    <clipPath id="ticket-photo-clip">
      <path d="M36 312V64A32 32 0 0 1 68 32H892A32 32 0 0 1 924 64V312Z"/>
    </clipPath>
  </defs>
  <rect width="960" height="1200" fill="#FAFAFA"/>
  <rect x="36" y="32" width="888" height="1136" rx="32" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="2"/>
  <image x="36" y="32" width="888" height="280" preserveAspectRatio="xMidYMid slice" clip-path="url(#ticket-photo-clip)" href="${imageDataUri}" xlink:href="${imageDataUri}"/>
  <rect x="36" y="32" width="888" height="280" fill="#000000" fill-opacity=".55" clip-path="url(#ticket-photo-clip)"/>
  <text x="80" y="88" fill="#3F3F46" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="2">EVENTRA · Digital ticket</text>
  <text x="80" y="145" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="19" font-weight="600">${escapeXml(categoryLabel(booking.event.category))}</text>
  <text x="80" y="${titleY}" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="42" font-weight="700">${textLines(titleLines, 80, 42)}</text>
  <text x="80" y="370" fill="#52525B" font-family="Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="2">Event details</text>
  <text x="80" y="424" fill="#52525B" font-family="Arial, sans-serif" font-size="17">Venue</text>
  <text x="80" y="464" fill="#000000" font-family="Arial, sans-serif" font-size="24" font-weight="600">${textLines(venueLines, 80, 32)}</text>
  <text x="520" y="424" fill="#52525B" font-family="Arial, sans-serif" font-size="17">Date and time</text>
  <text x="520" y="464" fill="#000000" font-family="Arial, sans-serif" font-size="24" font-weight="600">${textLines(dateLines, 520, 32)}</text>
  <text x="80" y="558" fill="#52525B" font-family="Arial, sans-serif" font-size="17">Tickets</text>
  <text x="80" y="598" fill="#000000" font-family="Arial, sans-serif" font-size="26" font-weight="700">${booking.tickets}</text>
  <text x="520" y="558" fill="#52525B" font-family="Arial, sans-serif" font-size="17">Total paid</text>
  <text x="520" y="598" fill="#000000" font-family="Arial, sans-serif" font-size="26" font-weight="700">${escapeXml(formatPrice(booking.total_price))}</text>
  <path d="M36 680H924" stroke="#E4E4E7" stroke-width="2" stroke-dasharray="8 10"/>
  <circle cx="36" cy="680" r="15" fill="#FAFAFA"/>
  <circle cx="924" cy="680" r="15" fill="#FAFAFA"/>
  <text x="80" y="754" fill="#52525B" font-family="Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="2">Booking reference</text>
  <rect x="68" y="786" width="824" height="142" rx="20" fill="#FAFAFA" stroke="#E4E4E7" stroke-width="2"/>
  <text x="96" y="844" fill="#000000" font-family="Consolas, monospace" font-size="${referenceLines.length > 1 ? 32 : 46}" font-weight="700">${textLines(referenceLines, 96, 42)}</text>
  <rect x="80" y="984" width="${cancelled ? 142 : 150}" height="42" rx="21" fill="${cancelled ? "#F4F4F5" : "#DCFCE7"}"/>
  <text x="104" y="1011" fill="${cancelled ? "#3F3F46" : "#15803D"}" font-family="Arial, sans-serif" font-size="18" font-weight="700">${cancelled ? "Cancelled" : "Confirmed"}</text>
  <text x="80" y="1098" fill="#52525B" font-family="Arial, sans-serif" font-size="18">Keep this ticket and show your booking reference at entry.</text>
  <image x="760" y="956" width="128" height="128" href="${verificationQrDataUri}" xlink:href="${verificationQrDataUri}"/>
  <text x="760" y="1110" fill="#52525B" font-family="Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="1">Scan to verify</text>
</svg>`;
}
