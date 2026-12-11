ALTER TABLE "events"
ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION;

ALTER TABLE "events"
ADD CONSTRAINT "events_location_coordinates_valid" CHECK (
    ("latitude" IS NULL AND "longitude" IS NULL)
    OR (
        "latitude" BETWEEN -90 AND 90
        AND "longitude" BETWEEN -180 AND 180
    )
);
