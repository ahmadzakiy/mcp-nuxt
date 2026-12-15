export default defineEventHandler(() => {
  const {
    aiProvider,
    openrouterModel,
    aiGatewayBaseUrl,
    aiGatewayModel,
    pixelMcpBaseUrl,
    mcp
  } = useRuntimeConfig();

  return {
    isHealthy: true,
    config: {
      aiProvider,
      openrouterModel,
      aiGatewayBaseUrl,
      aiGatewayModel,
      pixelMcpBaseUrl,
      mcp
    }
  };
});
