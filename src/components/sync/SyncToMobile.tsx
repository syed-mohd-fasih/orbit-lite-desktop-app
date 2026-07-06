import { useEffect, useRef, useState } from "react";
import { Smartphone, ShieldAlert, CheckCircle2, Loader2 } from "lucide-react";
import { startSync, stopSync, onSyncStatus, type SyncSession, type SyncStatus } from "@/lib/sync";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SyncToMobile() {
	const [session, setSession] = useState<SyncSession | null>(null);
	const [status, setStatus] = useState<SyncStatus | null>(null);
	const [busy, setBusy] = useState(false);
	const unlistenRef = useRef<(() => void) | null>(null);

	useEffect(() => {
		return () => {
			unlistenRef.current?.();
			stopSync().catch(() => {});
		};
	}, []);

	async function handleStart() {
		setBusy(true);
		try {
			unlistenRef.current?.();
			const unlisten = await onSyncStatus(setStatus);
			unlistenRef.current = unlisten;
			const s = await startSync();
			setSession(s);
			setStatus({ phase: "waiting", message: null });
		} catch (e) {
			setStatus({ phase: "error", message: String(e) });
		} finally {
			setBusy(false);
		}
	}

	async function handleStop() {
		await stopSync().catch(() => {});
		unlistenRef.current?.();
		unlistenRef.current = null;
		setSession(null);
		setStatus(null);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Smartphone className="size-4" /> Sync to Mobile
				</CardTitle>
			</CardHeader>
			<CardContent>
				{!session ? (
					<div className="space-y-3">
						<p className="text-sm text-muted-foreground">
							Transfer your data to the Orbit Lite mobile app over your local Wi-Fi. No internet or cloud
							involved.
						</p>
						<Button onClick={handleStart} disabled={busy}>
							{busy ? <Loader2 className="animate-spin" /> : <Smartphone />}
							Start pairing
						</Button>
					</div>
				) : (
					<div className="flex flex-col gap-4 sm:flex-row sm:items-start">
						<div
							className="shrink-0 rounded-lg border border-border bg-white p-3"
							// eslint-disable-next-line react/no-danger
							dangerouslySetInnerHTML={{ __html: session.qrSvg }}
						/>

						<div className="flex-1 space-y-3">
							<StatusLine status={status} />

							<div className="rounded-md bg-muted p-3 text-xs">
								<div className="mb-1 font-medium text-muted-foreground">Manual pairing</div>
								<div className="font-mono">
									{session.ip}:{session.port}
								</div>
								<div className="font-mono break-all text-muted-foreground">token: {session.token}</div>
							</div>

							<p className="flex items-start gap-2 text-xs text-muted-foreground">
								<ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
								LAN transfer is unencrypted. The one-time token stops other devices on your network from
								pulling your data.
							</p>

							<Button variant="outline" size="sm" onClick={handleStop}>
								{status?.phase === "completed" ? "Done" : "Cancel"}
							</Button>
						</div>
					</div>
				)}
			</CardContent>
		</Card>
	);
}

function StatusLine({ status }: { status: SyncStatus | null }) {
	if (!status) return null;

	const map: Record<string, { label: string; node: React.ReactNode }> = {
		waiting: {
			label: "Waiting for your phone to scan…",
			node: <Loader2 className="size-4 animate-spin text-muted-foreground" />,
		},
		connected: {
			label: "Phone connected — preparing data…",
			node: <Loader2 className="size-4 animate-spin text-primary" />,
		},
		sending: {
			label: "Transferring…",
			node: <Loader2 className="size-4 animate-spin text-primary" />,
		},
		completed: {
			label: "Sync complete!",
			node: <CheckCircle2 className="size-4 text-success" />,
		},
		error: {
			label: status.message ?? "Something went wrong.",
			node: <ShieldAlert className="size-4 text-danger" />,
		},
	};
	const entry = map[status.phase] ?? map.waiting;

	return (
		<div className="flex items-center gap-2 text-sm font-medium">
			{entry.node}
			<span>{entry.label}</span>
		</div>
	);
}
