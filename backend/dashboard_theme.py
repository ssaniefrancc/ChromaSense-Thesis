"""Shared AuthKit presentation for the data analysis dashboard."""

ICE = "#d1e4fa"
FOG = "#9da7ba"
BLUE = "#98c0ef"
EDGE = "rgba(186,215,247,0.10)"
# Categorical data uses distinct hues; the surrounding interface stays AuthKit.
CHART_COLORS = [
    "#f9d65c", "#ff8c69", "#85df69", "#79d7e8", "#6bafff", "#c4a4ed",
    "#c9b67a", "#e99a45", "#b76e52", "#df78bc", "#638cff", "#a78bfa",
]

SEASON_ORDER = [
    "Primavera Clara", "Primavera Verdadera", "Primavera Brillante",
    "Verano Claro", "Verano Verdadero", "Verano Suave",
    "Otoño Suave", "Otoño Verdadero", "Otoño Profundo",
    "Invierno Profundo", "Invierno Verdadero", "Invierno Brillante",
]
SEASON_COLORS = dict(zip(SEASON_ORDER, CHART_COLORS))


def style_chart(figure, *, scene=False):
    """Keep category colors consistent when filtering or switching tabs."""
    figure.update_layout(
        template="plotly_dark",
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font=dict(family="Inter, Arial, sans-serif", color=ICE, size=12),
        title=dict(font=dict(family="Space Grotesk, Inter, sans-serif", size=17, color=ICE), x=0),
        margin=dict(l=16, r=16, t=50 if figure.layout.title.text else 24, b=24),
        colorway=CHART_COLORS,
        hoverlabel=dict(bgcolor="#141b29", bordercolor="#35435b", font=dict(color=ICE, family="Inter, Arial, sans-serif")),
        legend=dict(title_text="", font=dict(color=FOG, size=11), bgcolor="rgba(0,0,0,0)"),
        modebar=dict(bgcolor="rgba(0,0,0,0)", color=FOG, activecolor=ICE),
    )
    figure.update_xaxes(gridcolor=EDGE, zerolinecolor=EDGE, linecolor=EDGE, tickfont=dict(color=FOG), title_font=dict(color=FOG))
    figure.update_yaxes(gridcolor=EDGE, zerolinecolor=EDGE, linecolor=EDGE, tickfont=dict(color=FOG), title_font=dict(color=FOG))
    if scene:
        axis = dict(
            showbackground=True,
            showgrid=True,
            gridcolor="#50647e",
            gridwidth=1.5,
            showline=True,
            linecolor="#9ab4d4",
            linewidth=2,
            zeroline=False,
            ticks="outside",
            tickcolor="#9ab4d4",
            tickfont=dict(color="#c7d3ea", size=11),
            nticks=6,
            title=dict(font=dict(color=ICE, size=13)),
        )
        figure.update_layout(
            height=560,
            scene=dict(
                bgcolor="#080d17",
                xaxis=dict(**axis, backgroundcolor="#142033"),
                yaxis=dict(**axis, backgroundcolor="#111b2b"),
                zaxis=dict(**axis, backgroundcolor="#0d1625"),
                aspectmode="cube",
                camera=dict(eye=dict(x=1.55, y=1.45, z=1.15)),
            ),
            legend=dict(font=dict(color=ICE, size=11)),
        )
    return figure
