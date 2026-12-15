<template>
  <MpFlex
    direction="column"
    alignItems="center"
    minHeight="100vh"
    background="background.surface"
    padding="4"
  >
    <MpFlex
      direction="column"
      alignItems="center"
      gap="8"
      :width="{ base: '100%', md: '800px' }"
    >
      <!-- Page Header -->
      <MpFlex direction="column" alignItems="center" gap="4">
        <MpText as="h1" size="h1" weight="semiBold">Agent Skills</MpText>
        <MpText size="body" color="text.secondary">
          Learn about Agent Skills and how to use the Pixel skill for
          implementing designs with Mekari Pixel 3 design system.
        </MpText>
      </MpFlex>

      <!-- What are Skills Section -->
      <MpFlex
        direction="column"
        gap="4"
        padding="6"
        backgroundColor="background.neutral"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="border.default"
      >
        <MpText as="h2" size="h2" weight="semiBold">
          What are Agent Skills
        </MpText>
        <MpText size="body" color="text.primary">
          Agent Skills are a lightweight, open format for extending AI agent
          capabilities with specialized knowledge and workflows. At its core, a
          skill is a folder containing a
          <code>SKILL.md</code> file with metadata and instructions that tell an
          agent how to perform a specific task.
        </MpText>

        <MpFlex direction="column" gap="3">
          <MpText size="label" weight="semiBold">How Skills Work:</MpText>
          <MpFlex direction="column" gap="2">
            <MpFlex gap="3" alignItems="start">
              <MpIcon name="done" variant="fill" color="icon.success" />
              <MpFlex direction="column" gap="1">
                <MpText size="body" weight="semiBold">Discovery</MpText>
                <MpText size="body-small" color="text.secondary">
                  At startup, agents load only the name and description of each
                  available skill.
                </MpText>
              </MpFlex>
            </MpFlex>

            <MpFlex gap="3" alignItems="start">
              <MpIcon name="done" variant="fill" color="icon.success" />
              <MpFlex direction="column" gap="1">
                <MpText size="body" weight="semiBold">Activation</MpText>
                <MpText size="body-small" color="text.secondary">
                  When a task matches a skill's description, the agent reads the
                  full instructions.
                </MpText>
              </MpFlex>
            </MpFlex>

            <MpFlex gap="3" alignItems="start">
              <MpIcon name="done" variant="fill" color="icon.success" />
              <MpFlex direction="column" gap="1">
                <MpText size="body" weight="semiBold">Execution</MpText>
                <MpText size="body-small" color="text.secondary">
                  The agent follows the instructions, optionally loading
                  referenced files as needed.
                </MpText>
              </MpFlex>
            </MpFlex>
          </MpFlex>
        </MpFlex>

        <MpText size="body-small" color="text.secondary">
          Learn more at
          <MpText
            as="a"
            href="https://agentskills.io/what-are-skills"
            target="_blank"
            color="text.link"
            is-text-link
          >
            agentskills.io
          </MpText>
        </MpText>
      </MpFlex>

      <!-- Skill List -->
      <MpFlex width="full" direction="column" gap="4">
        <MpText as="h2" size="h2" weight="semiBold">Pixel Skills</MpText>
        <MpText size="body" color="text.secondary">
          Synced from pixel-hub. Each skill is also served by the Pixel MCP
          server as a <code>skill://</code> resource.
        </MpText>

        <MpFlex
          v-for="skill in skills"
          :key="skill.name"
          direction="column"
          gap="3"
          padding="6"
          backgroundColor="background.neutral"
          borderRadius="lg"
          borderWidth="1px"
          :borderColor="
            selected?.name === skill.name ? 'border.focus' : 'border.default'
          "
        >
          <MpFlex justifyContent="space-between" alignItems="center" gap="4">
            <MpFlex direction="column" gap="1">
              <MpText size="label" weight="semiBold">{{ skill.name }}</MpText>
              <MpText size="body-small" color="text.secondary">
                {{ skill.files.length }} file{{
                  skill.files.length === 1 ? "" : "s"
                }}
              </MpText>
            </MpFlex>
            <MpFlex gap="2" flexShrink="0">
              <MpButton
                variant="ghost"
                size="sm"
                @click="selectSkill(skill.name)"
              >
                {{ selected?.name === skill.name ? "Hide" : "Preview" }}
              </MpButton>
              <MpButton
                variant="secondary"
                size="sm"
                left-icon="download"
                @click="downloadSkill(skill.name)"
              >
                Download ZIP
              </MpButton>
            </MpFlex>
          </MpFlex>

          <MpText size="body" color="text.primary">
            {{ skill.description }}
          </MpText>

          <MpFlex
            v-if="selected?.name === skill.name"
            direction="column"
            padding="4"
            backgroundColor="background.inverse"
            borderRadius="md"
            maxHeight="400px"
            overflow="auto"
          >
            <pre
              :class="
                css({
                  fontSize: '12px',
                  lineHeight: '1.5',
                  margin: '0',
                  color: 'text.inverse',
                  whiteSpace: 'pre-wrap'
                })
              "
            ><code>{{ skill.skillMd }}</code></pre>
          </MpFlex>
        </MpFlex>
      </MpFlex>

      <!-- Usage Instructions -->
      <MpFlex
        width="full"
        direction="column"
        gap="4"
        padding="6"
        backgroundColor="background.information"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="border.default"
      >
        <MpFlex gap="2" alignItems="start">
          <MpFlex direction="column" gap="3" width="full">
            <MpText size="h2" weight="semiBold">How to Use Pixel Skills</MpText>
            <MpFlex direction="column" gap="2">
              <MpText color="text.primary">
                1. Download a skill ZIP and extract it to your project's
                <code>.agents/skills/</code> (or <code>.claude/skills/</code>)
                directory
              </MpText>
              <MpText color="text.primary">
                2. Ensure your AI agent supports Agent Skills format
              </MpText>
              <MpText color="text.primary">
                3. Mention the task in your prompt, e.g. "Implement this with
                Pixel" — the agent loads the matching skill
              </MpText>
              <MpText color="text.primary">
                4. Connected to the Pixel MCP server? Clients that support MCP
                skills read them from <code>skill://</code> without a download
              </MpText>
            </MpFlex>
            <MpText weight="semiBold">Or, install using npx</MpText>
            <MpFlex
              direction="column"
              gap="3"
              p="4"
              background="background.inverse"
              rounded="md"
            >
              <MpText as="code" color="text.inverse">
                npx skills add ahmadzakiy/skills --skill 'pixel'
              </MpText>
            </MpFlex>
          </MpFlex>
        </MpFlex>
      </MpFlex>
    </MpFlex>
  </MpFlex>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { MpFlex, MpText, MpButton, MpIcon, css } from "@mekari/pixel3";
// Written by `pnpm sync` from pixel-hub/skills; zips live in public/skills
import skills from "~/data/skills.json";

const selectedName = ref<string | null>(null);
const selected = computed(
  () => skills.find((skill) => skill.name === selectedName.value) ?? null
);

const selectSkill = (name: string) => {
  selectedName.value = selectedName.value === name ? null : name;
};

const downloadSkill = (name: string) => {
  const link = document.createElement("a");
  link.href = `/skills/${name}.zip`;
  link.download = `${name}.zip`;
  link.click();
};
</script>
