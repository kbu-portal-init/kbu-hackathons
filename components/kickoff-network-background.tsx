"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; vx: number; vy: number; radius: number; hot: boolean };
type Packet = { from: number; to: number; progress: number; duration: number };

const FRAME_MS = 1_000 / 30;
const MAX_PACKETS = 8;

function seededRandom(seed: number) {
    let value = seed >>> 0;
    return () => {
        value = (Math.imul(value, 1_664_525) + 1_013_904_223) >>> 0;
        return value / 4_294_967_296;
    };
}

function makePoints(width: number, height: number): Point[] {
    const random = seededRandom(2_026 + width * 31 + height);
    const count = Math.min(100, Math.max(35, Math.round((width * height) / 20_000)));

    return Array.from({ length: count }, () => {
        const angle = random() * Math.PI * 2;
        const speed = 10 + random() * 8;

        return {
            x: random() * width,
            y: random() * height,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 1.5 + random() * 1.5,
            hot: random() < 0.05,
        };
    });
}

export function KickoffNetworkBackground({ animated = true }: { animated?: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const renderingContext = canvas.getContext("2d");
        if (!renderingContext) return;
        const context: CanvasRenderingContext2D = renderingContext;
        const element: HTMLCanvasElement = canvas;

        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        let width = 0;
        let height = 0;
        let points: Point[] = [];
        let packets: Packet[] = [];
        let frameId = 0;
        let lastFrame = 0;
        let packetClock = 0;
        let colors = { link: "", node: "", halo: "", hot: "", packet: "" };
        const themeElement =
            canvas.closest<HTMLElement>("[data-kickoff-theme], [data-winner-preview], [data-winner-stage-theme]") ??
            document.documentElement;

        function readColors() {
            const theme = getComputedStyle(themeElement);
            colors = {
                link: theme.getPropertyValue("--success").trim(),
                node: theme.getPropertyValue("--kickoff-node").trim(),
                halo: theme.getPropertyValue("--kickoff-halo").trim(),
                hot: theme.getPropertyValue("--primary").trim(),
                packet: theme.getPropertyValue("--kickoff-packet").trim(),
            };
        }

        function draw(deltaSeconds: number) {
            context.clearRect(0, 0, width, height);
            const limit = Math.min(width, height) * 0.23;
            const nearby: Array<[number, number]> = [];

            for (const point of points) {
                if (!motionPreference.matches) {
                    point.x += point.vx * deltaSeconds;
                    point.y += point.vy * deltaSeconds;
                    if (point.x < -20) point.x = width + 20;
                    if (point.x > width + 20) point.x = -20;
                    if (point.y < -20) point.y = height + 20;
                    if (point.y > height + 20) point.y = -20;
                }
            }

            context.strokeStyle = colors.link;
            context.lineWidth = 1.2;
            for (let from = 0; from < points.length; from += 1) {
                const a = points[from];
                for (let to = from + 1; to < points.length; to += 1) {
                    const b = points[to];
                    const distance = Math.hypot(a.x - b.x, a.y - b.y);
                    if (distance >= limit) continue;
                    context.globalAlpha = (1 - distance / limit) * 0.32;
                    context.beginPath();
                    context.moveTo(a.x, a.y);
                    context.lineTo(b.x, b.y);
                    context.stroke();
                    if (distance < limit * 0.7) nearby.push([from, to]);
                }
            }

            for (const point of points) {
                context.fillStyle = point.hot ? colors.hot : colors.node;
                context.shadowColor = point.hot ? colors.hot : colors.halo;
                context.shadowBlur = point.hot ? 16 : 18;
                context.globalAlpha = point.hot ? 0.7 : 0.85;
                context.beginPath();
                context.arc(point.x, point.y, point.radius + (point.hot ? 1 : 0), 0, Math.PI * 2);
                context.fill();
            }

            context.shadowBlur = 0;
            if (!motionPreference.matches) {
                packetClock += deltaSeconds;
                if (packetClock >= 0.8 && nearby.length > 0 && packets.length < MAX_PACKETS) {
                    packetClock = 0;
                    const [from, to] = nearby[Math.floor(Math.random() * nearby.length)];
                    packets.push({ from, to, progress: 0, duration: 4 + Math.random() * 4 });
                }
            }

            context.fillStyle = colors.packet;
            context.shadowColor = colors.node;
            context.shadowBlur = 14;
            context.globalAlpha = 0.95;
            packets = packets.filter((packet) => {
                packet.progress += deltaSeconds / packet.duration;
                if (packet.progress >= 1) return false;
                const a = points[packet.from];
                const b = points[packet.to];
                if (Math.hypot(a.x - b.x, a.y - b.y) >= limit) return false;
                context.beginPath();
                context.arc(
                    a.x + (b.x - a.x) * packet.progress,
                    a.y + (b.y - a.y) * packet.progress,
                    3,
                    0,
                    Math.PI * 2,
                );
                context.fill();
                return true;
            });
            context.shadowBlur = 0;
            context.globalAlpha = 1;
        }

        function stop() {
            window.cancelAnimationFrame(frameId);
            frameId = 0;
            lastFrame = 0;
        }

        function frame(time: number) {
            if (lastFrame === 0 || time - lastFrame >= FRAME_MS) {
                const deltaSeconds = lastFrame === 0 ? 0 : Math.min((time - lastFrame) / 1_000, 0.1);
                lastFrame = time;
                draw(deltaSeconds);
            }
            frameId = window.requestAnimationFrame(frame);
        }

        function start() {
            if (!animated || document.hidden || motionPreference.matches || frameId !== 0) return;
            frameId = window.requestAnimationFrame(frame);
        }

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
            element.width = Math.round(width * pixelRatio);
            element.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            points = makePoints(width, height);
            packets = [];
            packetClock = 0;
            draw(0);
        }

        function onMotionChange() {
            stop();
            packets = [];
            draw(0);
            start();
        }

        function onVisibilityChange() {
            if (document.hidden) stop();
            else start();
        }

        readColors();
        resize();
        start();
        const themeObserver = new MutationObserver(() => {
            readColors();
            if (!animated || motionPreference.matches) draw(0);
        });
        themeObserver.observe(themeElement, { attributes: true, attributeFilter: ["class", "data-kickoff-theme"] });
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", onVisibilityChange);
        motionPreference.addEventListener("change", onMotionChange);

        return () => {
            stop();
            themeObserver.disconnect();
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            motionPreference.removeEventListener("change", onMotionChange);
        };
    }, [animated]);

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
            <canvas ref={canvasRef} className="block size-full" />
        </div>
    );
}
