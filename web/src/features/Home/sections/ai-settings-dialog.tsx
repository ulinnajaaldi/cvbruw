import { CheckCircle, ChevronDown, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogPopup,
	DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectItem,
	SelectPopup,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { toastManager } from "#/components/ui/toast";
import { PROVIDERS, SETTINGS_KEY } from "#/features/Landing/config";
import type { SavedSettings } from "#/features/Landing/types";
import { loadSettings } from "#/features/Landing/utils";
import { testConnection } from "#/server/test-connection";

interface AiSettingsDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSaved?: () => void;
}

export function AiSettingsDialog({
	open,
	onOpenChange,
	onSaved,
}: AiSettingsDialogProps) {
	const [providerId, setProviderId] = useState("openai");
	const [apiKey, setApiKey] = useState("");
	const [baseUrl, setBaseUrl] = useState(PROVIDERS[0].baseUrl);
	const [model, setModel] = useState(PROVIDERS[0].model);
	const [showAdvanced, setShowAdvanced] = useState(false);
	const [testStatus, setTestStatus] = useState<
		"idle" | "testing" | "success" | "error"
	>("idle");
	const [testError, setTestError] = useState<string | null>(null);

	useEffect(() => {
		if (!open) return;
		const settings = loadSettings();
		setProviderId(settings.providerId);
		setApiKey(settings.apiKey);
		setBaseUrl(settings.baseUrl);
		setModel(settings.model);
		setTestStatus("idle");
		setTestError(null);
	}, [open]);

	const handleProviderChange = useCallback((id: string) => {
		setProviderId(id);
		setTestStatus("idle");
		const preset = PROVIDERS.find((p) => p.id === id);
		if (preset && preset.id !== "custom") {
			setBaseUrl(preset.baseUrl);
			setModel(preset.model);
		}
	}, []);

	const handleTestConnection = useCallback(async () => {
		if (!apiKey.trim()) return;
		setTestStatus("testing");
		setTestError(null);
		const result = await testConnection({
			data: {
				providerId,
				apiKey: apiKey.trim(),
				baseUrl: baseUrl.trim(),
				model: model.trim(),
			},
		});
		if (result.success) {
			setTestStatus("success");
		} else {
			setTestStatus("error");
			setTestError(result.error ?? "Connection failed");
		}
	}, [providerId, apiKey, baseUrl, model]);

	const handleSave = useCallback(() => {
		if (!apiKey.trim()) return;
		const settings: SavedSettings = {
			providerId,
			apiKey: apiKey.trim(),
			baseUrl: baseUrl.trim(),
			model: model.trim(),
		};
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		toastManager.add({
			type: "success",
			title: "AI settings saved",
			description: "Your key stays in this browser.",
		});
		onOpenChange(false);
		onSaved?.();
	}, [providerId, apiKey, baseUrl, model, onOpenChange, onSaved]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogPopup>
				<DialogHeader>
					<DialogTitle>AI provider settings</DialogTitle>
					<DialogDescription>
						Bring your own key. It is stored in this browser, then sent with
						each AI request through our stateless server to your provider. We do
						not keep it.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 px-6 pb-2">
					<div className="space-y-1.5">
						<Label
							htmlFor="editor-provider"
							className="text-xs font-medium text-muted-foreground"
						>
							Provider
						</Label>
						<Select
							value={providerId}
							onValueChange={(value) => {
								if (value) handleProviderChange(value);
							}}
						>
							<SelectTrigger id="editor-provider">
								<SelectValue />
							</SelectTrigger>
							<SelectPopup>
								{PROVIDERS.map((provider) => (
									<SelectItem key={provider.id} value={provider.id}>
										{provider.label}
									</SelectItem>
								))}
							</SelectPopup>
						</Select>
					</div>

					<div className="space-y-1.5">
						<Label
							htmlFor="editor-api-key"
							className="text-xs font-medium text-muted-foreground"
						>
							API key
						</Label>
						<Input
							id="editor-api-key"
							type="password"
							placeholder="sk-..."
							value={apiKey}
							onChange={(e) => {
								setApiKey(e.target.value);
								if (testStatus !== "idle") setTestStatus("idle");
							}}
							onKeyDown={(e) => {
								if (e.key === "Enter") handleSave();
							}}
						/>
						<button
							type="button"
							className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
							onClick={handleTestConnection}
							disabled={!apiKey.trim() || testStatus === "testing"}
						>
							{testStatus === "testing" ? (
								<Loader2 className="size-3 animate-spin" />
							) : testStatus === "success" ? (
								<CheckCircle className="size-3 text-emerald-600" />
							) : testStatus === "error" ? (
								<span className="inline-block size-1.5 rounded-full bg-destructive" />
							) : null}
							{testStatus === "testing"
								? "Testing connection…"
								: testStatus === "success"
									? "Connection successful"
									: testStatus === "error"
										? testError || "Connection failed"
										: "Test connection"}
						</button>
					</div>

					<button
						type="button"
						className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
						onClick={() => setShowAdvanced((value) => !value)}
					>
						Advanced settings
						<ChevronDown
							className={`size-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
						/>
					</button>

					{showAdvanced && (
						<div className="space-y-3 rounded-lg border border-border p-3">
							<div className="space-y-1">
								<Label
									htmlFor="editor-base-url"
									className="text-xs font-medium text-muted-foreground"
								>
									Base URL
								</Label>
								<Input
									id="editor-base-url"
									value={baseUrl}
									onChange={(e) => setBaseUrl(e.target.value)}
									placeholder="https://api.openai.com/v1"
								/>
								<p className="text-xs text-muted-foreground">
									/chat/completions or /messages is appended automatically.
								</p>
							</div>
							<div className="space-y-1">
								<Label
									htmlFor="editor-model"
									className="text-xs font-medium text-muted-foreground"
								>
									Model
								</Label>
								<Input
									id="editor-model"
									value={model}
									onChange={(e) => setModel(e.target.value)}
									placeholder="gpt-4o-mini"
								/>
							</div>
						</div>
					)}
				</div>

				<DialogFooter>
					<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
					<Button onClick={handleSave} disabled={!apiKey.trim()}>
						Save settings
					</Button>
				</DialogFooter>
			</DialogPopup>
		</Dialog>
	);
}
