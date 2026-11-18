import { CheckCircle, ChevronDown, Loader2, Settings, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectItem,
	SelectPopup,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { testConnection } from "#/server/test-connection";
import { PROVIDERS, SETTINGS_KEY } from "../config";
import type { SavedSettings } from "../types";
import { loadSettings } from "../utils";

const UploadOverlay: React.FC<{
	onClose: () => void;
	onFileReady: (file: File) => void;
	error: string | null;
}> = ({ onClose, onFileReady, error }) => {
	const [providerId, setProviderId] = useState("openai");
	const [apiKey, setApiKey] = useState("");
	const [baseUrl, setBaseUrl] = useState(PROVIDERS[0].baseUrl);
	const [model, setModel] = useState(PROVIDERS[0].model);
	const [showAdvanced, setShowAdvanced] = useState(false);
	const [testStatus, setTestStatus] = useState<
		"idle" | "testing" | "success" | "error"
	>("idle");
	const [testError, setTestError] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const portalContainerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const s = loadSettings();
		setProviderId(s.providerId);
		setApiKey(s.apiKey);
		setBaseUrl(s.baseUrl);
		setModel(s.model);
	}, []);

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
		localStorage.removeItem("cvbruw-openai-key");
		fileInputRef.current?.click();
	}, [providerId, apiKey, baseUrl, model]);

	const handleFileChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (file) {
				onFileReady(file);
			}
		},
		[onFileReady],
	);

	return (
		<div className="fixed inset-0 z-60 flex items-center justify-center bg-background/80 backdrop-blur-sm">
			<div className="relative mx-4 w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-lg">
				<div ref={portalContainerRef} />
				<div className="flex items-center justify-between">
					<h3 className="text-lg font-semibold">Configure AI Provider</h3>
					<button
						type="button"
						className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
						onClick={onClose}
					>
						<X className="size-4" />
					</button>
				</div>

				<p className="text-sm text-muted-foreground">
					Enter your API key to process resumes. It stays in this browser and is
					sent with each AI request through our stateless server to your
					provider.
				</p>

				<div className="space-y-3">
					<div className="space-y-1.5">
						<Label
							htmlFor="overlay-provider"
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
							<SelectTrigger id="overlay-provider">
								<SelectValue />
							</SelectTrigger>
							<SelectPopup portalProps={{ container: portalContainerRef }}>
								{PROVIDERS.map((p) => (
									<SelectItem key={p.id} value={p.id}>
										{p.label}
									</SelectItem>
								))}
							</SelectPopup>
						</Select>
					</div>

					<div className="space-y-1.5">
						<Label
							htmlFor="overlay-api-key"
							className="gap-1.5 text-xs font-medium text-muted-foreground"
						>
							API Key
						</Label>
						<Input
							id="overlay-api-key"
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
							className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
							onClick={handleTestConnection}
							disabled={!apiKey.trim() || testStatus === "testing"}
						>
							{testStatus === "testing" ? (
								<Loader2 className="size-3 animate-spin" />
							) : testStatus === "success" ? (
								<CheckCircle className="size-3 text-emerald-600" />
							) : testStatus === "error" ? (
								<span className="size-1.5 rounded-full bg-destructive inline-block" />
							) : null}
							{testStatus === "testing"
								? "Testing connection..."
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
						onClick={() => setShowAdvanced(!showAdvanced)}
					>
						<Settings className="size-3" />
						Advanced settings
						<ChevronDown
							className={`size-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
						/>
					</button>

					{showAdvanced && (
						<div className="space-y-2 rounded-lg border border-border p-3">
							<div className="space-y-1">
								<Label
									htmlFor="overlay-base-url"
									className="text-xs font-medium text-muted-foreground"
								>
									Base URL
								</Label>
								<Input
									id="overlay-base-url"
									value={baseUrl}
									onChange={(e) => setBaseUrl(e.target.value)}
									placeholder="https://api.openai.com/v1"
								/>
								<p className="text-xs text-muted-foreground">
									https://domain.com/v1 — /chat/completions or /messages
									appended automatically
								</p>
							</div>
							<div className="space-y-1">
								<Label
									htmlFor="overlay-model"
									className="text-xs font-medium text-muted-foreground"
								>
									Model
								</Label>
								<Input
									id="overlay-model"
									value={model}
									onChange={(e) => setModel(e.target.value)}
									placeholder="gpt-4o-mini"
								/>
							</div>
						</div>
					)}
				</div>

				{error && (
					<p className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
						{error}
					</p>
				)}

				<Button
					className="w-full"
					onClick={handleSave}
					disabled={!apiKey.trim()}
				>
					Save &amp; Upload
				</Button>

				<input
					ref={fileInputRef}
					type="file"
					accept=".pdf,application/pdf"
					className="hidden"
					onChange={handleFileChange}
				/>
			</div>
		</div>
	);
};

export default UploadOverlay;
