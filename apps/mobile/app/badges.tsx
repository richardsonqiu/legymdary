import { BADGES } from "@legymdary/shared";
import { View } from "react-native";
import { BackRow } from "../src/account/ui";
import { useBadges } from "../src/api/week";
import { BadgeWall } from "../src/badges/parts";
import { QueryBoundary, Screen, Text } from "../src/ui";

export default function Badges() {
  const q = useBadges();
  return (
    <Screen header={<BackRow />} onRefresh={() => void q.refresh()} refreshing={q.refreshing}>
      <View>
        <Text variant="display" accessibilityRole="header">
          Badges
        </Text>
        <Text tone="muted" style={{ fontSize: 14 }}>
          {q.data ? `${q.data.earned.length} of ${BADGES.length} earned. ` : ""}They add up over time and are never taken back
        </Text>
      </View>
      <QueryBoundary loading={q.loading} error={q.error} hasData={q.hasData} onRetry={() => void q.refresh()}>
        {q.data ? <BadgeWall data={q.data} /> : null}
      </QueryBoundary>
    </Screen>
  );
}
