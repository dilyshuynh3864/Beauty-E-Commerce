// Utility to fetch JSON data from a given path
export async function fetchData(jsonPath) {
  try {
    const response = await fetch(jsonPath);
    if (!response.ok) throw new Error("Network response was not ok");
    return await response.json();
  } catch (error) {
    console.error("Error fetching data:", error);
    return null;
  }
}
