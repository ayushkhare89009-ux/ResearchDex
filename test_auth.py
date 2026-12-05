import uuid
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import select

from app.core.config import Settings, get_settings
from app.core.security import verify_password
from app.db.session import SessionLocal
from app.main import app
from app.models.user import User


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


def _cleanup_user(email: str) -> None:
    with SessionLocal() as db:
        db_user = db.scalar(select(User).where(User.email == email))
        if db_user is not None:
            db.delete(db_user)
            db.commit()


def test_routes_registered() -> None:
    paths = {route.path for route in app.routes}
    expected = {
        "/",
        "/health",
        "/api/health",
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/logout",
        "/api/auth/me",
    }
    assert expected.issubset(paths)


def test_health_check_database_connected(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "db": True}


def test_production_rejects_default_jwt_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(
            app_env="production",
            jwt_secret_key="change-this-to-a-long-random-secret-key-in-production",
        )


def test_cors_preflight_allows_frontend_origin(client: TestClient) -> None:
    res = client.options(
        "/api/auth/login",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert res.headers.get("access-control-allow-credentials") == "true"


def test_pydantic_validation_errors(client: TestClient) -> None:
    # Short name
    r1 = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "valid@example.com", "password": "Password123!"},
    )
    assert r1.status_code == 422

    # Invalid email
    r2 = client.post(
        "/api/auth/register",
        json={"name": "Valid Name", "email": "not-an-email", "password": "Password123!"},
    )
    assert r2.status_code == 422

    # Password shorter than 8 characters
    r3 = client.post(
        "/api/auth/register",
        json={"name": "Valid Name", "email": "valid@example.com", "password": "short"},
    )
    assert r3.status_code == 422

    # Empty login password
    r4 = client.post(
        "/api/auth/login",
        json={"email": "valid@example.com", "password": ""},
    )
    assert r4.status_code == 422


def test_auth_end_to_end_and_security_flow(client: TestClient) -> None:
    unique_email = f"audit-{uuid.uuid4().hex[:10]}@example.com"
    password = "SecurePassword123!"
    name = "Audit Researcher"

    try:
        # 1. Protected endpoint rejects unauthenticated requests
        unauth_me = client.get("/api/auth/me")
        assert unauth_me.status_code == 401

        # 2. Protected endpoint rejects invalid / forged / expired JWT tokens
        bad_token_me = client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid.jwt.token"},
        )
        assert bad_token_me.status_code == 401

        settings = get_settings()
        expired_token = jwt.encode(
            {
                "sub": str(uuid.uuid4()),
                "exp": int((datetime.now(timezone.utc) - timedelta(minutes=5)).timestamp()),
            },
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        )
        expired_me = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert expired_me.status_code == 401

        # 3. Register new user (with surrounding whitespace/mixed case to test normalization)
        reg_res = client.post(
            "/api/auth/register",
            json={
                "name": f"  {name}  ",
                "email": f"  {unique_email.upper()} ",
                "password": password,
            },
        )
        assert reg_res.status_code == 201, reg_res.text
        reg_data = reg_res.json()
        assert reg_data["token_type"] == "bearer"
        assert reg_data["access_token"]
        assert reg_data["user"]["email"] == unique_email
        assert reg_data["user"]["name"] == name
        assert "password" not in reg_data["user"]
        assert "password_hash" not in reg_data["user"]
        assert settings.cookie_name in reg_res.cookies

        # 4. Verify user record in PostgreSQL with hashed password
        with SessionLocal() as db:
            db_user = db.scalar(select(User).where(User.email == unique_email))
            assert db_user is not None
            assert db_user.name == name
            assert db_user.password_hash != password
            assert db_user.password_hash.startswith("$argon2")
            assert verify_password(password, db_user.password_hash)

        # 5. Duplicate registration is rejected (case-insensitive)
        dup_res = client.post(
            "/api/auth/register",
            json={"name": name, "email": unique_email.upper(), "password": password},
        )
        assert dup_res.status_code == 409

        # 6. Login with incorrect credentials fails (wrong password & unknown email)
        bad_login = client.post(
            "/api/auth/login",
            json={"email": unique_email, "password": "WrongPassword999"},
        )
        assert bad_login.status_code == 401

        unknown_login = client.post(
            "/api/auth/login",
            json={"email": f"missing-{unique_email}", "password": password},
        )
        assert unknown_login.status_code == 401

        # 7. Login with correct credentials works (including whitespace/case normalization)
        login_res = client.post(
            "/api/auth/login",
            json={"email": f" {unique_email.upper()} ", "password": password},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        assert token

        # 8. Authenticated request to /api/auth/me works via Bearer token
        me_bearer = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me_bearer.status_code == 200
        me_json = me_bearer.json()
        assert me_json["email"] == unique_email
        assert me_json["name"] == name
        assert "password_hash" not in me_json

        # 9. Authenticated request via HttpOnly cookie works and logout clears it
        me_cookie = client.get("/api/auth/me")
        assert me_cookie.status_code == 200
        assert me_cookie.json()["email"] == unique_email

        logout_res = client.post("/api/auth/logout")
        assert logout_res.status_code == 200

        after_logout_me = client.get("/api/auth/me")
        assert after_logout_me.status_code == 401
    finally:
        _cleanup_user(unique_email)
