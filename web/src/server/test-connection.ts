import { createServerFn } from "@tanstack/react-start";

interface TestConnectionRequest {
	providerId: string;
	apiKey: string;
	baseUrl: string;
	model: string;
}

interface TestConnectionResponse {
	success: boolean;
	error?: string;
}

export const testConnection = createServerFn({ method: "POST" })
	.validator((data: TestConnectionRequest) => data)
	.handler(async ({ data }): Promise<TestConnectionResponse> => {
		const { providerId, apiKey, baseUrl, model } = data;

		if (!apiKey.trim()) {
			return { success: false, error: "API key is required" };
		}

		try {
			if (providerId === "claude" || baseUrl.includes("anthropic.com")) {
				const url = `${baseUrl}/messages`;
				const response = await fetch(url, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"x-api-key": apiKey,
						"anthropic-version": "2023-06-01",
					},
					body: JSON.stringify({
						model,
						max_tokens: 10,
						messages: [{ role: "user", content: "Hi" }],
					}),
				});

				if (!response.ok) {
					const body = await response.text();
					return {
						success: false,
						error: `API error ${response.status}: ${body.slice(0, 200)}`,
					};
				}
			} else {
				const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
				const response = await fetch(url, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${apiKey}`,
					},
					body: JSON.stringify({
						model,
						messages: [{ role: "user", content: "Hi" }],
						max_tokens: 10,
					}),
				});

				if (!response.ok) {
					const body = await response.text();
					return {
						success: false,
						error: `API error ${response.status}: ${body.slice(0, 200)}`,
					};
				}
			}

			return { success: true };
		} catch (err) {
			return {
				success: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	});
