"""Aggregate API router combining all route modules."""

from fastapi import APIRouter

from app.api.routes import auth, documents, shares, uploads

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(documents.router)
api_router.include_router(shares.router)
api_router.include_router(uploads.router)
