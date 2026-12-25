import type { DailyReportDto } from "@legymdary/shared";
import { useState } from "react";
import { View } from "react-native";
import { useApi, useMutation } from "../api/hooks";
import { PKEYS } from "../api/progress";
import { useAi } from "../account/Consent";
import { useAuth } from "../auth";
import { Button, Card, Section, Text, TextField } from "../ui";

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 4 }}>
      {items.map((s, i) => (
        <Text key={i} variant="body">
          • {s}
        </Text>
      ))}
    </View>
  );
}

function Brief({ r }: { r: DailyReportDto }) {
  return (
    <>
      <Text variant="heading">{r.headline}</Text>
      {r.standouts.length ? <Bullets items={r.standouts} /> : null}
      <Text variant="body">
        <Text variant="label">Training: </Text>
        {r.training}
      </Text>
      <Text variant="body">
        <Text variant="label">Food: </Text>
        {r.nutrition}
      </Text>
      <Text variant="body">
        <Text variant="label">Recovery: </Text>
        {r.recovery}
      </Text>
      {r.watchouts.length ? (
        <>
          <Text variant="label">Watch out</Text>
          <Bullets items={r.watchouts} />
        </>
      ) : null}
      {r.pattern ? (
        <Text variant="caption" tone="muted">
          {r.pattern}
        </Text>
      ) : null}
    </>
  );
}

/** The AI coach brief for a day and a question box (the web Insights page's "AI brief"). */
export function CoachBrief({ date }: { date: string }) {
  const { api } = useAuth();
  const stored = useApi(`${PKEYS.insights}:report:${date}`, (a) => a.report(date));
  const { run, isBusy } = useMutation();
  const withAi = useAi();
  const [made, setMade] = useState<DailyReportDto | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const report = made ?? stored.data?.report ?? null;

  const make = () => void run("make", () => withAi(() => api.makeReport(date)), "Couldn't make the brief").then((r) => r?.report && setMade(r.report));
  const ask = () =>
    void run("ask", () => withAi(() => api.ask(date, question.trim())), "Couldn't answer that").then((r) => {
      if (r) setAnswer(r.answer);
    });

  return (
    <Section title="Coach brief">
      <Card>
        {report ? (
          <Brief r={report} />
        ) : (
          <Text tone="muted">{stored.loading ? "Loading..." : "A short read of this day: what stood out, and what to do about training, food and sleep."}</Text>
        )}
        <Button title={report ? "Remake brief" : "Make the brief"} variant={report ? "secondary" : "primary"} loading={isBusy("make")} onPress={make} />
      </Card>
      <Card>
        <TextField label="Ask about this day" value={question} onChangeText={setQuestion} placeholder="e.g. Why was my sleep score low?" maxLength={500} multiline />
        <Button title="Ask" variant="secondary" disabled={question.trim().length < 3} loading={isBusy("ask")} onPress={ask} />
        {answer ? <Text variant="body">{answer}</Text> : null}
      </Card>
    </Section>
  );
}
