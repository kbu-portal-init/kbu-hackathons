import { memo } from "react";

type NetworkNode = {
    id: string;
    x: number;
    y: number;
    size: number;
    drift: number;
    delay: number;
};

type NetworkLink = {
    from: string;
    to: string;
    packet?: { duration: number; delay: number };
};

const nodes: NetworkNode[] = [
    { id: "north-west", x: 8, y: 18, size: 5, drift: 52, delay: -12 },
    { id: "north", x: 29, y: 8, size: 4, drift: 46, delay: -24 },
    { id: "north-east", x: 72, y: 12, size: 5, drift: 56, delay: -31 },
    { id: "east", x: 94, y: 35, size: 4, drift: 44, delay: -7 },
    { id: "south-east", x: 85, y: 82, size: 5, drift: 58, delay: -40 },
    { id: "south", x: 62, y: 93, size: 4, drift: 48, delay: -18 },
    { id: "south-west", x: 17, y: 86, size: 5, drift: 54, delay: -28 },
    { id: "west", x: 4, y: 58, size: 4, drift: 42, delay: -3 },
    { id: "upper-left-inner", x: 20, y: 34, size: 3, drift: 47, delay: -36 },
    { id: "upper-right-inner", x: 81, y: 28, size: 3, drift: 51, delay: -15 },
    { id: "lower-right-inner", x: 76, y: 70, size: 3, drift: 45, delay: -22 },
    { id: "lower-left-inner", x: 25, y: 72, size: 3, drift: 50, delay: -8 },
];

const links: NetworkLink[] = [
    { from: "north-west", to: "north", packet: { duration: 6.4, delay: -2 } },
    { from: "north", to: "north-east" },
    { from: "north-east", to: "east", packet: { duration: 5.2, delay: -4 } },
    { from: "east", to: "south-east" },
    { from: "south-east", to: "south", packet: { duration: 7.2, delay: -5 } },
    { from: "south", to: "south-west" },
    { from: "south-west", to: "west", packet: { duration: 5.8, delay: -3 } },
    { from: "west", to: "north-west" },
    { from: "north-west", to: "upper-left-inner" },
    { from: "upper-left-inner", to: "north", packet: { duration: 4.8, delay: -1 } },
    { from: "upper-left-inner", to: "lower-left-inner" },
    { from: "north-east", to: "upper-right-inner" },
    { from: "upper-right-inner", to: "east" },
    { from: "upper-right-inner", to: "lower-right-inner", packet: { duration: 6.8, delay: -6 } },
    { from: "lower-right-inner", to: "south-east" },
    { from: "lower-left-inner", to: "south-west", packet: { duration: 5.5, delay: -2 } },
];

function packetStyle(link: NetworkLink, from: NetworkNode, to: NetworkNode) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    return {
        left: `${from.x}%`,
        top: `${from.y}%`,
        "--packet-x": `${dx}vw`,
        "--packet-y": `${dy}vh`,
        "--packet-duration": `${link.packet?.duration ?? 6}s`,
        "--packet-delay": `${link.packet?.delay ?? 0}s`,
    } as React.CSSProperties;
}

export const KickoffNetworkBackground = memo(function KickoffNetworkBackground() {
    const nodeById = new Map(nodes.map((node) => [node.id, node]));

    return (
        <div aria-hidden="true" className="kickoff-network pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                <title>Ambient network background</title>
                {links.map((link) => {
                    const from = nodeById.get(link.from);
                    const to = nodeById.get(link.to);
                    if (!from || !to) return null;
                    return (
                        <line
                            className={`kickoff-network-link${link.from.includes("inner") || link.to.includes("inner") ? " kickoff-network-mobile-hidden" : ""}`}
                            key={`${link.from}-${link.to}`}
                            x1={from.x}
                            x2={to.x}
                            y1={from.y}
                            y2={to.y}
                        />
                    );
                })}
            </svg>

            {nodes.map((node) => (
                <span
                    className={`kickoff-network-node absolute${node.id.includes("inner") ? " kickoff-network-mobile-hidden" : ""}`}
                    key={node.id}
                    style={
                        {
                            left: `${node.x}%`,
                            top: `${node.y}%`,
                            width: `${node.size}px`,
                            height: `${node.size}px`,
                            "--node-drift": `${node.drift}s`,
                            "--node-delay": `${node.delay}s`,
                        } as React.CSSProperties
                    }
                />
            ))}

            {links.map((link) => {
                if (!link.packet) return null;
                const from = nodeById.get(link.from);
                const to = nodeById.get(link.to);
                if (!from || !to) return null;
                return (
                    <span
                        className={`kickoff-network-packet absolute${link.from.includes("inner") || link.to.includes("inner") ? " kickoff-network-mobile-hidden" : ""}`}
                        key={`packet-${link.from}-${link.to}`}
                        style={packetStyle(link, from, to)}
                    />
                );
            })}
        </div>
    );
});
