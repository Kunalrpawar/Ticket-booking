ALTER TABLE "events"
DROP CONSTRAINT "events_location_coordinates_valid";

ALTER TABLE "events"
ADD CONSTRAINT "events_location_coordinates_valid" CHECK (
    ("latitude" IS NULL AND "longitude" IS NULL)
    OR (
        "latitude" IS NOT NULL
        AND "longitude" IS NOT NULL
        AND "latitude" BETWEEN -90 AND 90
        AND "longitude" BETWEEN -180 AND 180
    )
);
