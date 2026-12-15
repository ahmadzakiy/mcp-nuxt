<!--
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Mekari Pixel-MCP demo — Result gallery (index)
  Source: chat description (revamp /result as entry/index)
  Token mode: Pixel 2.4 (set globally in app.vue)
  Patterns used: layout-shell (no-nav variant), index-view, empty-state
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  STATES INCLUDED:
    - Happy path: 5 result rows, whole-row click navigates
    - Empty state: illustrated fallback when RESULTS is empty
    - Null values: em dash (—) for missing description/pattern

  COPY DEFAULTS (input did not specify — iterate freely):
    - H1: "Results"
    - Subtitle: "Generated demo screens from the Pixel implement flow."
    - Empty title: "No results yet"
    - Empty helper: "Generated screens will appear here."

  CONVENTIONS applied (Mekari taste):
    - Rows not cards; surface page-header / white content (frame-vs-content)
    - No primary CTA (gallery has no single create action) — quiet by default
    - Pattern shown as plain secondary text, not a loud pill

  OPEN ITEMS for follow-up:
    - Row metadata is hand-authored; no runtime auto-listing of pages/result/*
    - Add a primary CTA (e.g. "Open chat") if a create action is wanted
  -->
<template>
  <MpFlex direction="column" width="100%" backgroundColor="background.stage">
    <!-- ═════ Page header (surface) ═════ -->
    <MpFlex
      direction="column"
      gap="1"
      backgroundColor="background.surface"
      paddingX="6"
      paddingTop="6"
      paddingBottom="4"
    >
      <MpText as="h1" size="h1" weight="semiBold" color="text.default">
        {{ PAGE_TITLE }}
      </MpText>
      <MpText size="body" color="text.secondary">
        {{ PAGE_SUBTITLE }}
      </MpText>
    </MpFlex>

    <!-- ═════ Content area (white) ═════ -->
    <MpFlex direction="column" paddingX="6" paddingTop="6" paddingBottom="10">
      <!-- ═════ Result table ═════ -->
      <MpTableContainer v-if="results.length > 0">
        <MpTable is-hoverable>
          <MpTableHead>
            <MpTableRow>
              <MpTableCell scope="col">{{ COL_TITLE }}</MpTableCell>
              <MpTableCell scope="col">{{ COL_DESCRIPTION }}</MpTableCell>
              <MpTableCell scope="col">{{ COL_PATTERN }}</MpTableCell>
              <MpTableCell scope="col" />
            </MpTableRow>
          </MpTableHead>
          <MpTableBody>
            <MpTableRow
              v-for="result in results"
              :key="result.path"
              :class="rowClass"
              @click="openResult(result.path)"
            >
              <MpTableCell as="td" scope="row">
                <MpText weight="semiBold" color="text.default">
                  {{ result.title }}
                </MpText>
              </MpTableCell>
              <MpTableCell as="td" scope="row">
                <MpText
                  :color="
                    result.description ? 'text.default' : 'text.secondary'
                  "
                >
                  {{ result.description || "—" }}
                </MpText>
              </MpTableCell>
              <MpTableCell as="td" scope="row">
                <MpText color="text.secondary">
                  {{ result.pattern || "—" }}
                </MpText>
              </MpTableCell>
              <MpTableCell as="td" scope="row">
                <MpFlex justifyContent="flex-end">
                  <MpIcon name="caret-right" color="icon.default" size="sm" />
                </MpFlex>
              </MpTableCell>
            </MpTableRow>
          </MpTableBody>
        </MpTable>
      </MpTableContainer>

      <!-- ═════ Empty state ═════ -->
      <MpFlex
        v-else
        direction="column"
        alignItems="center"
        justifyContent="center"
        gap="4"
        paddingY="20"
      >
        <MpIcon name="folder-open" color="icon.default" size="xl" />
        <MpFlex direction="column" alignItems="center" gap="1">
          <MpText weight="semiBold" size="label" color="text.default">
            {{ EMPTY_TITLE }}
          </MpText>
          <MpText size="label-small" color="text.secondary">
            {{ EMPTY_HELPER }}
          </MpText>
        </MpFlex>
      </MpFlex>
    </MpFlex>
  </MpFlex>
</template>

<script setup lang="ts">
// 1. Imports
import { ref } from "vue";
import {
  MpFlex,
  MpText,
  MpIcon,
  MpTable,
  MpTableContainer,
  MpTableHead,
  MpTableBody,
  MpTableRow,
  MpTableCell,
  css
} from "@mekari/pixel3";

// 2. Copy constants (edit freely)
const PAGE_TITLE = "Results";
const PAGE_SUBTITLE = "Generated demo screens from the Pixel implement flow.";
const COL_TITLE = "Title";
const COL_DESCRIPTION = "Description";
const COL_PATTERN = "Pattern";
const EMPTY_TITLE = "No results yet";
const EMPTY_HELPER = "Generated screens will appear here.";

// 3. Types
type ResultEntry = {
  title: string;
  description: string;
  pattern: string;
  path: string;
};

// 4. Data — hand-authored manifest of result/* demo pages
const results = ref<ResultEntry[]>([
  {
    title: "Create deal layout",
    description: "Multi-step form for configuring a deal layout",
    pattern: "Form view",
    path: "/result/test-0"
  },
  {
    title: "Customer support",
    description: "Knowledge dashboard with accuracy stats",
    pattern: "Dashboard",
    path: "/result/test-1"
  },
  {
    title: "Welcome back",
    description: "Sign-in form with field validation",
    pattern: "Auth form",
    path: "/result/test-2"
  },
  {
    title: "Customer support drawer",
    description: "Full-screen drawer with stats and Q&A table",
    pattern: "Drawer",
    path: "/result/test-3"
  },
  {
    title: "Conversations",
    description: "Agent inbox and conversation view",
    pattern: "Inbox",
    path: "/result/test-4"
  }
]);

// 5. Styles
const rowClass = css({ cursor: "pointer" });

// 6. Functions
const openResult = (path: string) => {
  navigateTo(path);
};
</script>
