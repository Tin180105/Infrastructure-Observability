"""Nhận webhook của Alertmanager (T45).

Định dạng payload: https://prometheus.io/docs/alerting/latest/configuration/#webhook_config
(version "4"). Chỉ kiểm các trường backend cần; trường lạ được giữ lại trong payload gốc.
"""
from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Alert(BaseModel):
    model_config = ConfigDict(extra="allow")

    status: Literal["firing", "resolved"]
    labels: dict[str, str]
    annotations: dict[str, str] = Field(default_factory=dict)
    startsAt: str
    endsAt: str | None = None
    fingerprint: str


class WebhookPayload(BaseModel):
    model_config = ConfigDict(extra="allow")

    version: str | None = None
    receiver: str | None = None
    status: Literal["firing", "resolved"]
    groupKey: str | None = None
    alerts: list[Alert] = Field(min_length=1)


def utc_now_iso() -> str:
    """Giờ UTC, ISO 8601, mili giây, hậu tố Z (quy ước T38 mục 2.2)."""
    return datetime.now(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
