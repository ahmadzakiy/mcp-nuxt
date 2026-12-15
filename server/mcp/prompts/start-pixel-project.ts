import {
  PixelError,
  getTemplateIndex,
  readTemplateGuide
} from "../utils/pixelContent";

export default defineMcpPrompt({
  title: "Start a Pixel project",
  description:
    "Start a new Vue/Nuxt project from a Pixel starter template for a Mekari product. The template's setup guide is attached.",
  arguments: [
    {
      name: "template",
      description:
        "Template name, e.g. jurnal-starter (Vue) or qontak-starter-nuxt (Nuxt)",
      required: true,
      complete: async ({ argument }) => ({
        values: (await getTemplateIndex())
          .map((entry) => entry.rawName)
          .filter((name) => name.includes(argument.value.toLowerCase()))
      })
    },
    {
      name: "app",
      description: "(Optional) What the app does, e.g. 'expense approval dashboard'"
    }
  ],
  handler: async ({ template: name = "", app }) => {
    const entry = (await getTemplateIndex()).find((t) => t.rawName === name);
    if (!entry) {
      throw new PixelError(
        404,
        `Unknown template '${name}'. Pick one from the suggestions.`
      );
    }

    return {
      description: `Start from ${entry.rawName}`,
      messages: [
        {
          role: "user",
          content: {
            type: "resource",
            resource: {
              uri: `pixel://templates/${entry.rawName}`,
              mimeType: "text/markdown",
              text: await readTemplateGuide(entry.rawName)
            }
          }
        },
        {
          role: "user",
          content: {
            type: "text",
            text: `Start a new ${entry.product} project (${entry.framework}) from the Pixel template "${entry.rawName}" whose setup guide is attached above.
${app ? `\nThe app: ${app}\n` : ""}
**Required Skills:** use the **Pixel** skill (skill://pixel/SKILL.md).

**Workflow:**
1. Follow the setup guide: layout shell, routing, state and i18n stay as the template wires them.
2. Build pages from Pixel components; call get-component before using one and get-block for ready-made sections.
3. Use Design Token 2.4 semantic tokens and check icon names with get-icon-name.`
          }
        }
      ]
    };
  }
});
