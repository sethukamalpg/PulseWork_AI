import React, { useEffect, useState } from "react";
import { Title, Muted, Grid, Card, StatNumber } from "../styles";
import api from "../services/api";

export default function Analytics() {
  const [data, setData] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });

  async function loadAnalytics() {
    try {
      const response = await api.get("/task/getAllTaskStats");
      const stats = response.data?.data || {};
      setData({
        total: stats.totalTasks ?? 0,
        pending: stats.totalPendingTasks ?? 0,
        inProgress: stats.totalInProgressTasks ?? 0,
        completed: stats.totalCompletedTasks ?? 0,
      });
    } catch (e) {
      console.error("Failed to load analytics:", e);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  return (
    <>
      <Title>Analytics</Title>
      <Muted>Simple overview of task progress.</Muted>
      <Grid style={{ marginTop: 20 }}>
        <Card>
          <Muted>Total</Muted>
          <StatNumber>{data.total}</StatNumber>
        </Card>
        <Card>
          <Muted>Pending</Muted>
          <StatNumber>{data.pending}</StatNumber>
        </Card>
        <Card>
          <Muted>In Progress</Muted>
          <StatNumber>{data.inProgress}</StatNumber>
        </Card>
        <Card>
          <Muted>Completed</Muted>
          <StatNumber>{data.completed}</StatNumber>
        </Card>
      </Grid>
    </>
  );
}
