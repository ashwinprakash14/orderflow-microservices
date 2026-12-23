import { NextResponse } from "next/server"

export async function GET() {
    return NextResponse.json(
        {
            service: "product-service",
            status: "UP",
            timestamp: new Date().toISOString(),
        },
        { status: 200 }
    )
} 