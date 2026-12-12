from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.db.session import get_db
from app.schemas.event import EventCreate, EventOut, EventUpdate
from app.services import event_service as svc

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def list_events(db: Session = Depends(get_db)):
    return svc.to_out_many(db, svc.list_upcoming(db))


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
def create_event(data: EventCreate, db: Session = Depends(get_db)):
    return svc.to_out(svc.create_event(db, data), 0)


@router.get("/{event_id}", response_model=EventOut, dependencies=[Depends(get_current_user)])
def get_event(event_id: int, db: Session = Depends(get_db)):
    return svc.to_out_many(db, [svc.get_event(db, event_id)])[0]


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(event_id: int, data: EventUpdate, db: Session = Depends(get_db)):
    return svc.to_out_many(db, [svc.update_event(db, event_id, data)])[0]


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_admin)])
def delete_event(event_id: int, db: Session = Depends(get_db)):
    svc.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
