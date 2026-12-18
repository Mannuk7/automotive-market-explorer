
// ==========================================
// AUTOMOTIVE MARKET EXPLORER
// INTERACTIVE D3.JS VISUALIZATION
// ==========================================

const margin = { top: 25, right: 30, bottom: 55, left: 65 };

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip");

// Convert CSV values into numbers
function getNumber(value) {
    if (!value || value.trim() === "") return null;

    const number = Number(value.replace(/[$,]/g, ""));
    return Number.isFinite(number) ? number : null;
}

// Load dataset using D3
d3.csv("data/data.csv").then(function(rawData) {

    const cars = rawData.map(row => ({
        make: row["Make"]?.trim(),
        model: row["Model"]?.trim(),
        year: getNumber(row["Year"]),
        msrp: getNumber(row["MSRP"]),
        horsepower: getNumber(row["Engine HP"]),
        cylinders: getNumber(row["Engine Cylinders"]),
        transmission: row["Transmission Type"]?.trim(),
        vehicleSize: row["Vehicle Size"]?.trim(),
        cityMPG: getNumber(row["city mpg"]),
        highwayMPG: getNumber(row["highway MPG"])
    })).filter(d =>
        d.make && d.model && d.year !== null
    );

    console.log("Loaded vehicles:", cars.length);

    // Populate manufacturer filter
    const manufacturers = [...new Set(cars.map(d => d.make))].sort();

    d3.select("#manufacturer")
        .selectAll("option.dynamic")
        .data(manufacturers)
        .join("option")
        .attr("class", "dynamic")
        .attr("value", d => d)
        .text(d => d);

    // Populate year filter
    const years = [...new Set(cars.map(d => d.year))]
        .sort((a, b) => b - a);

    d3.select("#year")
        .selectAll("option.dynamic")
        .data(years)
        .join("option")
        .attr("class", "dynamic")
        .attr("value", d => d)
        .text(d => d);

    // ======================================
    // DASHBOARD STATISTICS
    // ======================================

    function updateStatistics(data) {

        const price = d3.mean(
            data.filter(d => d.msrp > 0),
            d => d.msrp
        );

        const hp = d3.mean(
            data.filter(d => d.horsepower > 0),
            d => d.horsepower
        );

        const mpg = d3.mean(
            data.filter(d => d.cityMPG > 0),
            d => d.cityMPG
        );

        d3.select("#totalVehicles")
            .text(data.length.toLocaleString());

        d3.select("#averagePrice")
            .text(price ? d3.format("$,.0f")(price) : "N/A");

        d3.select("#averageHP")
            .text(hp ? d3.format(",.0f")(hp) + " HP" : "N/A");

        d3.select("#averageMPG")
            .text(mpg ? d3.format(".1f")(mpg) + " MPG" : "N/A");
    }

    // ======================================
    // COMMON CHART SETUP
    // ======================================

    function setupChart(selector) {

        const svg = d3.select(selector);
        svg.selectAll("*").remove();

        const width = svg.node().getBoundingClientRect().width;
        const height = 350;

        svg.attr("viewBox", `0 0 ${width} ${height}`);

        return {
            svg,
            width,
            height,
            innerWidth: width - margin.left - margin.right,
            innerHeight: height - margin.top - margin.bottom
        };
    }

    // ======================================
    // CHART 1: AVERAGE PRICE BY MANUFACTURER
    // HORIZONTAL BAR CHART
    // ======================================

    function drawPriceChart(data) {

        const { svg, width, innerWidth, innerHeight } =
            setupChart("#priceChart");

        const averages = d3.rollups(
            data.filter(d => d.msrp > 0),
            v => d3.mean(v, d => d.msrp),
            d => d.make
        )
        .map(([make, price]) => ({ make, price }))
        .sort((a, b) => b.price - a.price)
        .slice(0, 10);

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scaleLinear()
            .domain([0, d3.max(averages, d => d.price) || 1])
            .nice()
            .range([0, innerWidth]);

        const y = d3.scaleBand()
            .domain(averages.map(d => d.make))
            .range([0, innerHeight])
            .padding(0.2);

        g.append("g")
            .attr("class", "axis")
            .call(d3.axisLeft(y));

        g.append("g")
            .attr("class", "axis")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("$~s")));

        g.selectAll(".price-bar")
            .data(averages)
            .join("rect")
            .attr("class", "price-bar")
            .attr("x", 0)
            .attr("y", d => y(d.make))
            .attr("width", d => x(d.price))
            .attr("height", y.bandwidth())
            .attr("fill", "#2563eb")
            .attr("rx", 4)
            .on("mouseover", function(event, d) {
                tooltip.style("opacity", 1)
                    .html(`<strong>${d.make}</strong><br>
                    Average MSRP: ${d3.format("$,.0f")(d.price)}`);
            })
            .on("mousemove", function(event) {
                tooltip.style("left", (event.pageX + 12) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                tooltip.style("opacity", 0);
            });

        g.append("text")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight + 45)
            .attr("text-anchor", "middle")
            .text("Average Vehicle Price ($)");
    }

    // ======================================
    // CHART 2: HORSEPOWER VS PRICE
    // SCATTERPLOT
    // ======================================

    function drawScatterChart(data) {

        const { svg, innerWidth, innerHeight } =
            setupChart("#scatterChart");

        const points = data.filter(d =>
            d.horsepower > 0 && d.msrp > 0
        );

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scaleLinear()
            .domain([0, d3.max(points, d => d.horsepower) || 1])
            .nice()
            .range([0, innerWidth]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(points, d => d.msrp) || 1])
            .nice()
            .range([innerHeight, 0]);

        g.append("g")
            .attr("class", "axis")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(d3.axisBottom(x));

        g.append("g")
            .attr("class", "axis")
            .call(d3.axisLeft(y).ticks(6).tickFormat(d3.format("$~s")));

        g.append("text")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight + 45)
            .attr("text-anchor", "middle")
            .text("Horsepower (HP)");

        g.append("text")
            .attr("transform", "rotate(-90)")
            .attr("x", -innerHeight / 2)
            .attr("y", -48)
            .attr("text-anchor", "middle")
            .text("Vehicle Price ($)");

        // Use a maximum of 600 points to keep the chart readable
        const plottedPoints = points.length > 600
            ? d3.shuffle([...points]).slice(0, 600)
            : points;

        g.selectAll(".dot")
            .data(plottedPoints)
            .join("circle")
            .attr("class", "dot")
            .attr("cx", d => x(d.horsepower))
            .attr("cy", d => y(d.msrp))
            .attr("r", 4)
            .attr("fill", "#0d9488")
            .attr("opacity", 0.55)
            .on("mouseover", function(event, d) {
                d3.select(this).attr("r", 7).attr("opacity", 1);

                tooltip.style("opacity", 1)
                    .html(`<strong>${d.make} ${d.model}</strong><br>
                    Horsepower: ${d.horsepower} HP<br>
                    MSRP: ${d3.format("$,.0f")(d.msrp)}`);
            })
            .on("mousemove", function(event) {
                tooltip.style("left", (event.pageX + 12) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                d3.select(this).attr("r", 4).attr("opacity", 0.55);
                tooltip.style("opacity", 0);
            });
    }

    // ======================================
    // CHART 3: FUEL EFFICIENCY
    // GROUPED BAR CHART
    // ======================================

    function drawMPGChart(data) {

        const { svg, innerWidth, innerHeight } =
            setupChart("#mpgChart");

        const averages = d3.rollups(
            data.filter(d => d.cityMPG > 0 && d.highwayMPG > 0),
            v => ({
                city: d3.mean(v, d => d.cityMPG),
                highway: d3.mean(v, d => d.highwayMPG)
            }),
            d => d.make
        )
        .map(([make, mpg]) => ({ make, ...mpg }))
        .sort((a, b) => b.city - a.city)
        .slice(0, 8);

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x0 = d3.scaleBand()
            .domain(averages.map(d => d.make))
            .range([0, innerWidth])
            .padding(0.2);

        const x1 = d3.scaleBand()
            .domain(["City", "Highway"])
            .range([0, x0.bandwidth()])
            .padding(0.08);

        const y = d3.scaleLinear()
            .domain([0, d3.max(averages, d => Math.max(d.city, d.highway)) || 1])
            .nice()
            .range([innerHeight, 0]);

        g.append("g")
            .attr("class", "axis")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(d3.axisBottom(x0))
            .selectAll("text")
            .attr("transform", "rotate(-30)")
            .style("text-anchor", "end");

        g.append("g")
            .attr("class", "axis")
            .call(d3.axisLeft(y));

        const groups = g.selectAll(".mpg-group")
            .data(averages)
            .join("g")
            .attr("class", "mpg-group")
            .attr("transform", d => `translate(${x0(d.make)},0)`);

        groups.selectAll("rect")
            .data(d => [
                { type: "City", value: d.city, make: d.make },
                { type: "Highway", value: d.highway, make: d.make }
            ])
            .join("rect")
            .attr("x", d => x1(d.type))
            .attr("y", d => y(d.value))
            .attr("width", x1.bandwidth())
            .attr("height", d => innerHeight - y(d.value))
            .attr("fill", d => d.type === "City" ? "#2563eb" : "#0d9488")
            .attr("rx", 2)
            .on("mouseover", function(event, d) {
                tooltip.style("opacity", 1)
                    .html(`<strong>${d.make}</strong><br>
                    ${d.type} MPG: ${d.value.toFixed(1)}`);
            })
            .on("mousemove", function(event) {
                tooltip.style("left", (event.pageX + 12) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                tooltip.style("opacity", 0);
            });

        const legend = g.append("g")
            .attr("transform", `translate(${innerWidth - 145},-10)`);

        [
            { name: "City", color: "#2563eb" },
            { name: "Highway", color: "#0d9488" }
        ].forEach((item, i) => {
            legend.append("rect")
                .attr("x", 0)
                .attr("y", i * 20)
                .attr("width", 11)
                .attr("height", 11)
                .attr("fill", item.color);

            legend.append("text")
                .attr("x", 17)
                .attr("y", i * 20 + 10)
                .style("font-size", "11px")
                .text(item.name);
        });
    }

    // ======================================
    // CHART 4: VEHICLE PRICE BY YEAR
    // LINE CHART
    // ======================================

    function drawYearChart(data) {

        const { svg, innerWidth, innerHeight } =
            setupChart("#yearChart");

        const yearlyData = d3.rollups(
            data.filter(d => d.msrp > 0),
            v => d3.mean(v, d => d.msrp),
            d => d.year
        )
        .map(([year, price]) => ({ year, price }))
        .sort((a, b) => a.year - b.year);

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scaleLinear()
            .domain(d3.extent(yearlyData, d => d.year) || [0, 1])
            .range([0, innerWidth]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(yearlyData, d => d.price) || 1])
            .nice()
            .range([innerHeight, 0]);

        g.append("g")
            .attr("class", "axis")
            .attr("transform", `translate(0,${innerHeight})`)
            .call(d3.axisBottom(x).tickFormat(d3.format("d")));

        g.append("g")
            .attr("class", "axis")
            .call(d3.axisLeft(y).ticks(6).tickFormat(d3.format("$~s")));

        const line = d3.line()
            .x(d => x(d.year))
            .y(d => y(d.price));

        g.append("path")
            .datum(yearlyData)
            .attr("fill", "none")
            .attr("stroke", "#2563eb")
            .attr("stroke-width", 3)
            .attr("d", line);

        g.selectAll(".year-dot")
            .data(yearlyData)
            .join("circle")
            .attr("class", "year-dot")
            .attr("cx", d => x(d.year))
            .attr("cy", d => y(d.price))
            .attr("r", 5)
            .attr("fill", "#0d9488")
            .on("mouseover", function(event, d) {
                tooltip.style("opacity", 1)
                    .html(`<strong>${d.year}</strong><br>
                    Average MSRP: ${d3.format("$,.0f")(d.price)}`);
            })
            .on("mousemove", function(event) {
                tooltip.style("left", (event.pageX + 12) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                tooltip.style("opacity", 0);
            });

        g.append("text")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight + 45)
            .attr("text-anchor", "middle")
            .text("Model Year");
    }

    // ======================================
    // UPDATE ALL VISUALIZATIONS
    // ======================================

    function updateDashboard(data) {

        updateStatistics(data);

        drawPriceChart(data);
        drawScatterChart(data);
        drawMPGChart(data);
        drawYearChart(data);
    }

    // ======================================
    // FILTERS
    // ======================================

    function filterData() {

        const selectedMake =
            d3.select("#manufacturer").property("value");

        const selectedYear =
            d3.select("#year").property("value");

        let filteredCars = cars;

        if (selectedMake !== "All") {
            filteredCars = filteredCars.filter(
                d => d.make === selectedMake
            );
        }

        if (selectedYear !== "All") {
            filteredCars = filteredCars.filter(
                d => d.year === Number(selectedYear)
            );
        }

        updateDashboard(filteredCars);

        console.log("Filtered vehicles:", filteredCars.length);
    }

    d3.select("#manufacturer").on("change", filterData);
    d3.select("#year").on("change", filterData);

    d3.select("#reset").on("click", function() {

        d3.select("#manufacturer").property("value", "All");
        d3.select("#year").property("value", "All");

        filterData();
    });

    // Initial dashboard
    updateDashboard(cars);

    console.log("All four D3 charts loaded successfully!");

}).catch(function(error) {

    console.error("Dataset loading error:", error);

    alert("Could not load data.csv. Check your file location.");

});
